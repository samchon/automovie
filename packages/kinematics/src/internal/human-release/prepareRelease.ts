import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IFittedRelease } from "../projectile-flight/IFittedRelease";
import type { IRelease } from "../projectile-flight/IRelease";
import { throwerOf } from "../projectile-flight/throwerOf";
import { fittedVelocity } from "./fittedVelocity";
import type { IPreparedRelease } from "./IPreparedRelease";
import type { IReleaseSwing } from "./IReleaseSwing";
import { releaseSwing } from "./releaseSwing";
import { releasingHands } from "./releasingHands";

export function prepareRelease(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  prior: Reader,
): IAutoMovieResult<IPreparedRelease, IAutoMovieCompilerFinding, null> {
  const actions = snapshot.timing.humans ?? [];
  const releases = new Map<string, Pick<IRelease, "time">>();
  for (const { row, parts } of actions) for (const part of parts) {
    if ((part.type !== "custodyLaunch" && part.type !== "custodyLoose") || part.props.prop === undefined) continue;
    const { prop, time } = part.props;
    const at = row.instants.find((instant) => instant.name === time)?.filmSecond;
    if (at !== undefined && at <= row.interval.end && at < (releases.get(prop)?.time ?? Infinity))
      releases.set(prop, { time: at });
  }
  const arms: IGoalTrack[] = [];
  const consumed = new Set<IHumanAction.Part>();
  const swings: { readonly part: IHumanAction.Part; readonly release: NonNullable<IReleaseSwing["release"]> }[] = [];
  const errors: IAutoMovieCompilerFinding[] = [];
  for (const { row, parts } of actions) for (const [index, part] of parts.entries()) {
    if (part.type !== "custodyLaunch" || !part.props.swing || !context.actors.has(row.performer)) continue;
    const path = ["performers", row.performer, "actions", row.action, "parts", index, "props"];
    if (consumed.has(part)) return motionFailure("motion.release", "conflict", row.action,
      "a distinct launch per occurrence", "Two release clocks share the same operand.", path);
    consumed.add(part);
    const { props } = part;
    const time = row.instants.find((instant) => instant.name === props.time)?.filmSecond;
    if (time === undefined || !props.sides.length) {
      errors.push(...motionFailure("motion.release", "timing", props.time, "a played release by at least one hand",
        "The release is missing or no hand makes it.", [...path, time === undefined ? "time" : "sides"]).errors);
      continue;
    }
    for (const hands of releasingHands(row, props, time, prior)) {
      const result = releaseSwing(context, prior, row, props, releases, throwerOf(snapshot, row), hands);
      if (!result.success) {
        for (const error of result.errors) errors.push({ ...error, segments: [...path, ...error.segments] });
        continue;
      }
      arms.push(...result.value.tracks);
      if (result.value.release) swings.push({ part, release: result.value.release });
    }
  }
  if (errors.length) return { success: false, value: null, errors };
  return { success: true, value: {
    arms, consumed,
    fitted(reader) {
      const measured = new Map<IHumanAction.Part, Map<string, IFittedRelease>>();
      for (const { part, release } of swings) {
        const result = fittedVelocity(reader, release);
        if (!result.success) return result;
        const props = measured.get(part) ?? new Map<string, IFittedRelease>();
        props.set(release.prop, result.value);
        measured.set(part, props);
      }
      return { success: true, value: measured };
    },
  } };
}
