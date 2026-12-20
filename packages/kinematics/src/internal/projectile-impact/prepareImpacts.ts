import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionPropLaunch as Launch,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { retainedPropsOf } from "../performance/retainedProps";
import type { IPreparedFlights } from "../projectile-flight/IPreparedFlights";
import type { prepareLaunch } from "../projectile-flight/prepareLaunch";
import { preparePaths } from "../projectile-flight/preparePaths";
import { sphereTouch } from "./sphereTouch";
import { strikingPart } from "./strikingPart";

export function prepareImpacts(
  snapshot: IPerformanceSnapshot,
  reader: Reader,
  request: Pick<IAutoMovieCompilerRequest, "model" | "environment"> | undefined,
  locators: readonly IStrikeLocator[],
): IAutoMovieResult<IPreparedFlights & { readonly contacts: readonly Reader.IContact[] }, IAutoMovieCompilerFinding, null> {
  type Strike = Extract<IHumanAction.Part, { type: "custodyStrike" }>["props"];
  type Release = Parameters<typeof prepareLaunch>[0];
  const humans: readonly IHumanAction[] = snapshot.timing.humans ?? [];
  type Prop = IPerformanceSnapshot["props"][number];
  const props: Map<string, Prop> = new Map(snapshot.props.map((item) => [item.id, item]));
  const retained: ReturnType<typeof retainedPropsOf> = retainedPropsOf(reader);
  const controlled: Set<string> = new Set(reader.custody.map((item) => item.prop));
  for (const { launch } of retained?.releases?.values() ?? []) controlled.add(launch.prop);
  for (const { parts } of humans) for (const part of parts)
    if (part.type === "drive") controlled.add(part.props.prop);
  const landings: Map<Reader.IAction, IStrikeLocator> = new Map();
  for (const locator of locators) if (locator.contact !== undefined) landings.set(locator.row, locator);
  const releases: Map<string, Release> = new Map();
  const contacts: Reader.IContact[] = [];
  const errors: IAutoMovieCompilerFinding[] = [];

  function bind(row: Reader.IAction, strike: Strike): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
    const { prop, aim, contact } = strike;
    const time: number | undefined = row.instants.find((item) => item.name === strike.time)?.filmSecond;
    if (time === undefined || time < row.interval.start)
      return motionFailure("motion.impact", "reference", strike.time, "a placed impact instant",
        "The strike has no played anchor.", ["time"]);
    if (time > row.interval.end || time === reader.interval.end) return { success: true, value: null };
    const staged: Prop | undefined = props.get(prop);
    if (!staged) return motionFailure("motion.impact", "reference", prop, "a staged prop",
      "The strike names no declared object.", ["prop"]);
    if (staged.fixed || staged.held || staged.worn || staged.mounted || staged.mate ||
        controlled.has(prop) || releases.has(prop) || retained?.placed?.(prop, { filmSecond: time, side: "left" }))
      return motionFailure("motion.impact", "conflict", prop, "an independently stationary prop",
        "An attachment, drive or other trajectory controls the struck prop.", ["prop"]);
    // The locator supplies a prescribed tangent before fitting. A deflection
    // needs the actual relative velocity at the displayed material point.
    if (aim.type === "deflect")
      return motionFailure("motion.impact", "service", prop, "a measured incoming contact velocity",
        "No fitted material velocity determines the normal response.", ["aim"]);
    const landing: IStrikeLocator | undefined = landings.get(row);
    if (!landing?.point || !landing.struck || landing.contact !== time)
      return motionFailure("motion.impact", "reference", strike.time, "a landing on this occurrence and instant",
        "The action has no matching strike contact.", ["time"]);
    const part: Reader.IContact["part"] | null = strikingPart(strike, landing.point);
    if (!part) return motionFailure("motion.impact", "conflict", strike.effector.type,
      "the same striking surface and carrying hand", "The landing uses another effector.", ["effector"]);
    if (contact === "sphere") {
      const sphere: Launch.ISphere | undefined = retained?.spheres?.get(prop);
      if (!sphere) return motionFailure("motion.impact", "reference", prop, "one measured spherical collider",
        "The ball has no unique sphere for contact.", ["contact"]);
      const touch: ReturnType<typeof sphereTouch> = sphereTouch(reader, row, time, landing.point, staged.frame, sphere);
      if (!touch.success) return touch;
    }
    releases.set(prop, { row, time, prop, frame: structuredClone(staged.frame), props: { aim } });
    contacts.push({
      performer: row.performer, action: row.action, counterpart: prop, part, kind: "strike",
      start: time, end: time, support: { kind: "prop", subject: prop, carries: false },
    });
    return { success: true, value: null };
  }

  for (const { row, parts } of humans) for (const [index, part] of parts.entries()) {
    if (part.type !== "custodyStrike") continue;
    const result: ReturnType<typeof bind> = bind(row, part.props);
    if (!result.success) for (const error of result.errors) errors.push({
      ...error, segments: ["performers", row.performer, "actions", row.action, ...row.occurrence.path,
        "parts", index, "props", ...error.segments],
    });
  }
  if (errors.length) return { success: false, errors, value: null };
  const paths: ReturnType<typeof preparePaths> = preparePaths(snapshot, reader, request, releases);
  if (!paths.success) return paths;
  return { success: true, value: { ...paths.value, contacts: contacts.sort((a, b) => a.start - b.start) } };
}
