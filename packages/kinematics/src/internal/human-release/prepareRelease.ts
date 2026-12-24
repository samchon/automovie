import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRelease } from "../projectile-flight/IRelease";
import type { IPreparedRelease } from "./IPreparedRelease";
import type { IReleaseSwing } from "./IReleaseSwing";
import { fittedVelocity } from "./fittedVelocity";
import { releaseSwing } from "./releaseSwing";

export function prepareRelease(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  prior: Reader,
): IAutoMovieResult<IPreparedRelease, IAutoMovieCompilerFinding, null> {
  const actions = snapshot.timing.humans ?? [];
  const releases = new Map<string, Pick<IRelease, "time">>();
  for (const { row, parts } of actions) for (const part of parts) {
    if (
      (part.type !== "custodyLaunch" &&
      part.type !== "custodyLoose") ||
      part.props.prop === undefined
    )
      continue;
    const { prop, time } = part.props;
    const at = row.instants.find(
      (instant) => instant.name === time,
    )?.filmSecond;
    if (
      at !== undefined &&
      at <= row.interval.end &&
      at < (releases.get(prop)?.time ??
      Infinity)
    )
      releases.set(prop, { time: at });
  }
  const arms: IGoalTrack[] = [];
  const consumed = new Set<IHumanAction.Part>();
  const swings = new Map<IHumanAction.Part, IReleaseSwing>();
  const errors: IAutoMovieCompilerFinding[] = [];
  for (const { row, parts } of actions) for (
    const [index, part] of
    parts.entries()
  ) {
    // The errors of a later action may only follow from those of this one.
    if (errors.length && !index) break;
    if (
      part.type !== "custodyLaunch" ||
      !part.props.swing ||
      !context.actors.has(row.performer)
    )
      continue;
    context.visit?.(row);
    const path = [
      "performers",
      row.performer,
      "actions",
      row.action,
      "parts",
      index,
      "props",
    ];
    if (consumed.has(part)) return motionFailure("motion.release", "conflict", row.action,
      "a distinct launch per occurrence", "Two release clocks share the same operand.", path);
    consumed.add(part);
    const result = releaseSwing(context, prior, row, part.props, releases);
    if (!result.success) {
      for (const error of result.errors)
        errors.push({ ...error, segments: [...path, ...error.segments] });
      continue;
    }
    arms.push(result.value.track);
    swings.set(part, result.value);
  }
  if (errors.length) return { success: false, value: null, errors };
  return {
    success: true,
    value: {
      arms,
      consumed,
      fitted(reader) {
        const velocities = new Map<IHumanAction.Part, Vector>();
        for (const [part, swing] of swings) {
          context.visit?.(
            actions.find(({ parts }) => parts.includes(part))?.row,
          );
          const result = fittedVelocity(reader, swing);
          if (!result.success) return result;
          velocities.set(part, result.value);
        }
        return { success: true, value: velocities };
      },
    },
  };
}
