import {
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { bodyPart } from "../human-goals/bodyPart";
import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { retainedPropsOf } from "../performance/retainedProps";
import { rigsOf } from "../performance/retainedRigs";
import type { IPreparedFlights } from "../projectile-flight/IPreparedFlights";
import { mergeFlights } from "../projectile-flight/mergeFlights";
import type { prepareLaunch } from "../projectile-flight/prepareLaunch";
import { preparePaths } from "../projectile-flight/preparePaths";
import { bodyTouch } from "./bodyTouch";
import { deflect } from "./deflect";
import type { IStrikingSurface } from "./IStrikingSurface";
import { sphereTouch } from "./sphereTouch";
import { strikingPart } from "./strikingPart";
import { targetsProp } from "./targetsProp";
import { touchTolerance } from "./touchTolerance";

/**
 * Send off every struck prop, each blow from where the flight before it has brought the prop.
 *
 * @param extend A reader that shows the flights of the earlier blows as well. A
 *   second blow on one prop needs it.
 */
export function prepareImpacts(
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  request: Pick<IAutoMovieCompilerRequest, "model" | "environment"> | undefined,
  locators: readonly IStrikeLocator[],
  extend?: (struck: IPreparedFlights) => Reader,
): IAutoMovieResult<IPreparedFlights & { readonly contacts: readonly Reader.IContact[] }, IAutoMovieCompilerFinding, null> {
  type Strike = Extract<IHumanAction.Part, { type: "custodyStrike" }>["props"];
  type Release = Parameters<typeof prepareLaunch>[0];
  type Prop = IPerformanceSnapshot["props"][number];
  interface IBlow {
    readonly row: Reader.IAction;
    readonly strike: Strike;
    readonly time: number;
    readonly path: readonly (string | number)[];
  }
  const humans: readonly IHumanAction[] = snapshot.timing.humans ?? [];
  const props: Map<string, Prop> = new Map(snapshot.props.map((item) => [item.id, item]));
  const retained: ReturnType<typeof retainedPropsOf> = retainedPropsOf(reader);
  const controlled: Set<string> = new Set();
  const incoming: Set<string> = new Set();
  for (const { launch } of retained?.releases?.values() ?? []) incoming.add(launch.prop);
  for (const { parts } of humans) for (const part of parts)
    if (part.type === "drive") controlled.add(part.props.prop);
  const used: Set<IStrikeLocator> = new Set();
  const contacts: Reader.IContact[] = [];
  const errors: IAutoMovieCompilerFinding[] = [];

  /** The state that the blow finds the prop in. */
  function meet(prop: string, sample: Reader.ISample): IAutoMovieResult<
    { readonly frame: Frame; readonly velocity: Vector }, IAutoMovieCompilerFinding, null> {
    const flights: readonly Reader.IFlight[] = sample.flights.filter((item) => item.prop === prop);
    const state = flights[0]?.state;
    return flights.length === 1 && state?.rotation
      ? { success: true, value: { frame: { position: state.position, rotation: state.rotation }, velocity: state.velocity } }
      : motionFailure("motion.impact", "reference", prop, "one incoming flight at impact",
        "The strike has no unique incoming flight.", ["time"]);
  }

  function bind({ row, strike, time }: IBlow, reader: Reader): IAutoMovieResult<Release, IAutoMovieCompilerFinding, null> {
    const { prop, aim, contact, effector } = strike;
    const staged: Prop | undefined = props.get(prop);
    if (!staged) return motionFailure("motion.impact", "reference", prop, "a staged prop",
      "The strike names no declared object.", ["prop"]);
    const moving: boolean = incoming.has(prop);
    const instant: Reader.IInstant = { filmSecond: time, side: "left" };
    if (staged.fixed || (staged.held && !moving) || staged.worn || staged.mounted || staged.mate || controlled.has(prop) ||
        reader.custody.some((item) => item.prop === prop && (!moving || item.interval.end >= time)) ||
        (!moving && retained?.placed?.(prop, instant)))
      return motionFailure("motion.impact", "conflict", prop, "a flying or independently stationary prop",
        "An attachment, drive or other trajectory controls the struck prop.", ["prop"]);
    // Strike and custody share the scheduled row, including its repeat occurrence.
    const matching: readonly IStrikeLocator[] = locators.filter((item) => item.row === row && item.contact === time);
    const [landing] = matching;
    if (matching.length > 1 || (landing && used.has(landing))) return motionFailure("motion.impact", "conflict", prop,
      "one landing for one struck prop", "The landing is ambiguous or already used.", ["prop"]);
    // A trap or a parry of the ball lands no blow of its own. The body part that
    // it names stands in the ball's way.
    const point: IStrikeLocator["point"] = landing?.point;
    if (landing || aim.type !== "deflect") {
      if (!landing || !point || !landing.struck)
        return motionFailure("motion.impact", "reference", strike.time, "a landing on this occurrence and instant",
          "The action has no matching strike contact.", ["time"]);
      if (landing.taken) return motionFailure("motion.impact", "conflict", prop,
        "a free strike", "The partner's blade takes this landing.", ["prop"]);
      if (!targetsProp(landing.struck, prop, contact === "sphere"))
        return motionFailure("motion.impact", "conflict", prop, "the struck prop's site or a verified sphere contact",
          "The landing does not identify this prop's material.", ["prop"]);
    }
    let part: Reader.IContact["part"] | null = point ? strikingPart(strike, point) : null;
    if (point && !part) return motionFailure("motion.impact", "conflict", effector.type,
      "the same striking surface and carrying hand", "The landing uses another effector.", ["effector"]);

    let frame: Frame = staged.frame;
    let velocity: Vector = { x: 0, y: 0, z: 0 };
    let outgoing: Strike["aim"] = aim;
    if (moving || contact === "sphere" || aim.type === "deflect") {
      const sample: ReturnType<Reader["read"]> = reader.read(instant);
      if (!sample.success) return sample;
      if (moving) {
        const met: ReturnType<typeof meet> = meet(prop, sample.value);
        if (!met.success) return met;
        ({ frame, velocity } = met.value);
      }
      if (contact === "sphere" || aim.type === "deflect") {
        const sphere: Launch.ISphere | undefined = retained?.spheres?.get(prop);
        if (!sphere) return motionFailure("motion.impact", "reference", prop, "one measured spherical collider",
          "The ball has no unique sphere for contact.", ["contact"]);
        const actor: Reader.ISubject | undefined = sample.value.performers.find((item) => item.id === row.performer);
        if (!actor) return motionFailure("motion.impact", "reference", row.performer, "a posed striker",
          "The striking performer has no displayed frame.", ["effector"]);
        const centre: Vector = Rigid.preparePoint(frame)(sphere.centre);
        const touch: IAutoMovieResult<IStrikingSurface, IAutoMovieCompilerFinding, null> = point
          ? sphereTouch(actor, point, centre) : bodyTouch(actor, rigsOf(reader)?.get(row.performer), effector, centre);
        if (!touch.success) return touch;
        const tolerance: ReturnType<typeof touchTolerance> = touchTolerance(row, "motion.impact", []);
        if (!tolerance.success) return tolerance;
        const gap: number = touch.value.distance - sphere.radius;
        if (Math.abs(gap) > tolerance.value)
          return motionFailure("motion.impact", "reach", gap,
            `a sphere surface within ${tolerance.value} m of the displayed effector`,
            "The striking surface misses or penetrates the ball at impact.", ["contact"]);
        part ??= bodyPart(touch.value.bone, effector.type === "back");
        if (aim.type === "deflect") {
          const left: ReturnType<typeof deflect> = deflect(reader, row, time, touch.value, centre, velocity,
            retained?.bodies?.get(prop) ?? { body: null, sphere }, aim.restitution);
          if (!left.success) return left;
          outgoing = { type: "velocity", velocity: left.value };
        }
      }
    }
    if (!part) return motionFailure("motion.impact", "reference", effector.type, "a striking part of the body",
      "Nothing identifies the part that touches the prop.", ["effector"]);
    if (outgoing.type === "deflect") return motionFailure("motion.impact", "service", prop, "a resolved deflection",
      "The deflection has no contact.", ["aim"]);
    if (landing) used.add(landing);
    contacts.push({
      performer: row.performer, action: row.action, counterpart: prop, part, kind: "strike",
      start: time, end: time, support: { kind: "prop", subject: prop, carries: false },
    });
    return { success: true, value: { row, time, prop, frame: structuredClone(frame), props: { aim: outgoing } } };
  }

  function record(path: IBlow["path"], found: readonly IAutoMovieCompilerFinding[]): void {
    for (const error of found) errors.push({ ...error, segments: [...path, ...error.segments] });
  }

  // The blows on one prop follow each other. The first of every prop depend on
  // nothing struck, the second on the first.
  const rounds: IBlow[][] = [];
  const blows: IBlow[] = [];
  for (const { row, parts } of humans) for (const [index, part] of parts.entries()) {
    if (part.type !== "custodyStrike") continue;
    const path: IBlow["path"] = ["performers", row.performer, "actions", row.action, ...row.occurrence.path,
      "parts", index, "props"];
    const time: number | undefined = row.instants.find((item) => item.name === part.props.time)?.filmSecond;
    if (time === undefined || time < row.interval.start)
      record(path, motionFailure("motion.impact", "reference", part.props.time, "a placed impact instant",
        "The strike has no played anchor.", ["time"]).errors);
    else if (time <= row.interval.end && time !== reader.interval.end) blows.push({ row, strike: part.props, time, path });
  }
  const counts: Map<string, { count: number; time: number }> = new Map();
  for (const blow of blows.sort((a, b) => a.time - b.time)) {
    const { prop } = blow.strike;
    const before: { count: number; time: number } | undefined = counts.get(prop);
    if (before?.time === blow.time) {
      record(blow.path, motionFailure("motion.impact", "conflict", prop, "one blow at a time on a prop",
        "Two blows send the prop off at the same instant.", ["prop"]).errors);
      continue;
    }
    const count: number = before?.count ?? 0;
    counts.set(prop, { count: count + 1, time: blow.time });
    (rounds[count] ??= []).push(blow);
  }

  const struck: IPreparedFlights[] = [];
  let shown: Reader = reader;
  for (const [index, round] of rounds.entries()) {
    if (index > 0) {
      if (!extend) return motionFailure("motion.impact", "service", round[0]!.strike.prop,
        "a reader of the flight that the last blow began", "The second blow cannot see where the first has sent the prop.");
      shown = extend(mergeFlights(struck));
    }
    const releases: Map<string, Release> = new Map();
    for (const blow of round) {
      const release: ReturnType<typeof bind> = bind(blow, shown);
      if (release.success) releases.set(blow.strike.prop, release.value);
      else record(blow.path, release.errors);
    }
    if (errors.length) return { success: false, errors, value: null };
    const paths: ReturnType<typeof preparePaths> = preparePaths(snapshot, shown, request, releases);
    if (!paths.success) return paths;
    struck.push(paths.value);
    for (const { strike } of round) incoming.add(strike.prop);
  }
  if (errors.length) return { success: false, errors, value: null };
  return { success: true, value: { ...mergeFlights(struck), contacts: contacts.sort((a, b) => a.start - b.start) } };
}
