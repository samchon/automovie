import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { retainedPropsOf } from "../performance/retainedProps";
import type { IPreparedFlights } from "../projectile-flight/IPreparedFlights";
import type { prepareLaunch } from "../projectile-flight/prepareLaunch";
import { preparePaths } from "../projectile-flight/preparePaths";
import { sphereTouch } from "./sphereTouch";
import { strikingPart } from "./strikingPart";
import { targetsProp } from "./targetsProp";

export function prepareImpacts(
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  request: Pick<IAutoMovieCompilerRequest, "model" | "environment"> | undefined,
  locators: readonly IStrikeLocator[],
  visit?: IGoalContext["visit"],
): IAutoMovieResult<IPreparedFlights & { readonly contacts: readonly Reader.IContact[] }, IAutoMovieCompilerFinding, null> {
  type Strike = Extract<IHumanAction.Part, { type: "custodyStrike" }>["props"];
  type Release = Parameters<typeof prepareLaunch>[0];
  const humans: readonly IHumanAction[] = snapshot.timing.humans ?? [];
  type Prop = IPerformanceSnapshot["props"][number];
  const props: Map<string, Prop> = new Map(
    snapshot.props.map((item) => [item.id, item]),
  );
  const retained: ReturnType<typeof retainedPropsOf> = retainedPropsOf(reader);
  const controlled: Set<string> = new Set();
  const incoming = new Set<string>();
  for (const { launch } of retained?.releases?.values() ??
    [])
    incoming.add(launch.prop);
  for (const { parts } of humans) for (const part of parts)
    if (part.type === "drive") controlled.add(part.props.prop);
  // Strike and custody share the scheduled row, including its repeat occurrence.
  const landings: Map<Reader.IAction, IStrikeLocator | null> = new Map();
  for (const locator of locators) if (locator.contact !== undefined)
    landings.set(locator.row, landings.has(locator.row) ? null : locator);
  const releases: Map<string, Release> = new Map();
  const contacts: Reader.IContact[] = [];
  const errors: IAutoMovieCompilerFinding[] = [];

  function bind(
    row: Reader.IAction,
    strike: Strike,
  ): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
    const { prop, aim, contact } = strike;
    const time: number | undefined = row.instants.find(
      (item) => item.name === strike.time,
    )?.filmSecond;
    if (time === undefined || time < row.interval.start)
      return motionFailure("motion.impact", "reference", strike.time, "a placed impact instant",
        "The strike has no played anchor.", ["time"]);
    if (time > row.interval.end || time === reader.interval.end)
      return { success: true, value: null };
    const staged: Prop | undefined = props.get(prop);
    if (!staged) return motionFailure("motion.impact", "reference", prop, "a staged prop",
      "The strike names no declared object.", ["prop"]);
    const moving = incoming.has(prop);
    const instant: Reader.IInstant = { filmSecond: time, side: "left" };
    if (staged.fixed || (staged.held &&
      !moving) || staged.worn || staged.mounted || staged.mate ||
        controlled.has(prop) || releases.has(prop) || (moving &&
          contact !== "sphere") ||
        reader.custody.some((item) => item.prop === prop && (!moving || item.interval.end >= time)) ||
        (!moving && retained?.placed?.(prop, instant)))
      return motionFailure("motion.impact", "conflict", prop, "a free sphere or independently stationary prop",
        "An attachment, drive or other trajectory controls the struck prop.", ["prop"]);
    // The locator supplies a prescribed tangent before fitting. A deflection
    // needs the actual relative velocity at the displayed material point.
    if (aim.type === "deflect")
      return motionFailure("motion.impact", "service", prop, "a measured incoming contact velocity",
        "No fitted material velocity determines the normal response.", ["aim"]);
    const landing: IStrikeLocator | null | undefined = landings.get(row);
    if (landing === null) return motionFailure("motion.impact", "conflict", prop,
      "one landing for one struck prop", "The landing is ambiguous or already used.", ["prop"]);
    if (!landing?.point || !landing.struck || landing.contact !== time)
      return motionFailure("motion.impact", "reference", strike.time, "a landing on this occurrence and instant",
        "The action has no matching strike contact.", ["time"]);
    if (landing.taken) return motionFailure("motion.impact", "conflict", prop,
      "a free strike", "The partner's blade takes this landing.", ["prop"]);
    const part: Reader.IContact["part"] | null = strikingPart(
      strike,
      landing.point,
    );
    if (!part) return motionFailure("motion.impact", "conflict", strike.effector.type,
      "the same striking surface and carrying hand", "The landing uses another effector.", ["effector"]);
    if (!targetsProp(landing.struck, prop, contact === "sphere"))
      return motionFailure("motion.impact", "conflict", prop, "the struck prop's site or a verified sphere contact",
        "The landing does not identify this prop's material.", ["prop"]);
    let frame = staged.frame;
    if (contact === "sphere") {
      const sphere: Launch.ISphere | undefined = retained?.spheres?.get(prop);
      if (!sphere) return motionFailure("motion.impact", "reference", prop, "one measured spherical collider",
        "The ball has no unique sphere for contact.", ["contact"]);
      const sample = reader.read(instant);
      if (!sample.success) return sample;
      if (moving) {
        const flights = sample.value.flights.filter(
          (item) => item.prop === prop,
        );
        const state = flights[0]?.state;
        if (flights.length !== 1 || !state?.rotation)
          return motionFailure("motion.impact", "reference", prop, "one incoming sphere at impact",
            "The strike has no unique incoming flight.", ["time"]);
        frame = { position: state.position, rotation: state.rotation };
      }
      const touch: ReturnType<typeof sphereTouch> = sphereTouch(
        sample.value,
        row,
        landing.point,
        frame,
        sphere,
      );
      if (!touch.success) return touch;
    }
    landings.set(row, null);
    releases.set(prop, {
      row,
      time,
      prop,
      frame: structuredClone(frame),
      props: { aim },
    });
    contacts.push({
      performer: row.performer,
      action: row.action,
      counterpart: prop,
      part,
      kind: "strike",
      start: time,
      end: time,
      support: { kind: "prop", subject: prop, carries: false },
    });
    return { success: true, value: null };
  }

  for (const { row, parts } of humans) for (
    const [index, part] of
    parts.entries()
  ) {
    // The errors of a later action may only follow from those of this one.
    if (errors.length && !index) break;
    if (part.type !== "custodyStrike") continue;
    visit?.(row);
    const result: ReturnType<typeof bind> = bind(row, part.props);
    if (!result.success) for (const error of result.errors) errors.push({
      ...error, segments: ["performers", row.performer, "actions", row.action, ...row.occurrence.path,
        "parts", index, "props", ...error.segments],
    });
  }
  if (errors.length) return { success: false, errors, value: null };
  visit?.(undefined);
  const paths: ReturnType<typeof preparePaths> = preparePaths(
    snapshot,
    reader,
    request,
    releases,
  );
  if (!paths.success) return paths;
  return {
    success: true,
    value: {
      ...paths.value,
      contacts: contacts.sort((a, b) => a.start - b.start),
    },
  };
}
