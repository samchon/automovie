import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Refuse two limits that overlap in time and leave a joint's axis no range.
 */
export function admitHumanLimits(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): void {
  const limits: readonly IAutoMovieMotionHumanAuthoring.ILimit[] =
    parts.flatMap(
      (
        part: IAutoMovieMotionHumanPreparedPart,
      ): readonly IAutoMovieMotionHumanAuthoring.ILimit[] => part.limits,
    );
  limits.forEach(
    (limit: IAutoMovieMotionHumanAuthoring.ILimit, i: number): void =>
      limits
        .slice(0, i)
        .filter(
          (other: IAutoMovieMotionHumanAuthoring.ILimit): boolean =>
            other.start < limit.end && limit.start < other.end,
        )
        .forEach((other: IAutoMovieMotionHumanAuthoring.ILimit): void =>
          (Object.keys(limit.joints) as AutoMovieHumanoidBone[]).forEach(
            (bone: AutoMovieHumanoidBone): void =>
              (["flexion", "abduction", "twist"] as const).forEach((axis: keyof IAutoMovieMotionHumanLimits.IJoint): void => {
                const mine: IAutoMovieMotionHumanLimits.IRange =
                  limit.joints[bone]![axis];
                const theirs: IAutoMovieMotionHumanLimits.IRange =
                  other.joints[bone]?.[axis] ?? mine;
                const minimum: number = Math.max(mine.minimum, theirs.minimum);
                const maximum: number = Math.min(mine.maximum, theirs.maximum);
                if (minimum > maximum)
                  throw new AutoMovieMotionHumanRefusal({
                    kind: "parameter",
                    axis: `limits[${i}].joints.${bone}.${axis}`,
                    value: mine,
                    feasible: {
                      kind: "range",
                      minimum: theirs.minimum,
                      maximum: theirs.maximum,
                      unit: "degrees",
                    },
                    reason: `two limits over one second leave ${bone}'s ${axis} no range`,
                    fix: "narrow the joint to ranges that overlap, or at times that do not",
                  });
              }),
          ),
        ),
  );
}
