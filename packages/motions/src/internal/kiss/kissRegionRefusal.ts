import type { IAutoMovieMotionHumanKiss } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Name a head command's reach refusal on the kiss's own axis.
 *
 * The kiss writes the head command's `goal.target` from its `region`, so a
 * head point the spine and the neck cannot bring to that goal is the kiss's
 * region out of reach; the author repairs it where the partner stands, not in
 * a goal the kiss never exposes. The miss stays in the reason and every other
 * error passes unchanged.
 *
 * @param error What the head command threw.
 * @param region The kiss's region.
 * @returns The refusal on `region`, or `error` itself.
 */
export function kissRegionRefusal(
  error: unknown,
  region: IAutoMovieMotionHumanKiss.IParams["region"],
): unknown {
  if (
    !(error instanceof AutoMovieMotionHumanRefusal) ||
    error.kind !== "reach" ||
    error.axis !== "goal.target"
  )
    return error;
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    ...(error.performer === "" ? {} : { performer: error.performer }),
    ...(error.act === "" ? {} : { act: error.act }),
    ...(error.instance === 0 ? {} : { instance: error.instance }),
    ...(error.group === undefined ? {} : { group: error.group }),
    axis: "region",
    value: region,
    feasible: error.feasible,
    reason: `the partner's ${region} is out of the lips' reach: ${error.reason}`,
    fix: "bring the partner nearer, or step closer first",
  });
}
