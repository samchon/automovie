import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import type { Target as AutoMovieMotionHumanAuditTangleModelTarget } from "./Target";
import { prepareBeyond as autoMovieMotionHumanAuditTangleModelPrepareBeyond } from "./prepareBeyond";

/**
 * The deepest any probe of segment `i` lies in segment `j` beyond its own
 * reference depth there.
 * Parameter m: The body's model.
 * Parameter i: The segment whose probes are read.
 * Parameter j: The segment they are read in.
 * Returns: The reader, as `prepareBeyond` reads: metres; zero when no probe
 * lies deeper.
 */
export function prepareExcess(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  i: number,
  j: number,
): (
  placed: IAutoMovieMotionHumanColliders.IPlaced,
  target: AutoMovieMotionHumanAuditTangleModelTarget,
) => number {
  const beyond: (
    placed: IAutoMovieMotionHumanColliders.IPlaced,
    target: AutoMovieMotionHumanAuditTangleModelTarget,
  ) => Float64Array = autoMovieMotionHumanAuditTangleModelPrepareBeyond(
    m,
    i,
    j,
  );
  return (
    placed: IAutoMovieMotionHumanColliders.IPlaced,
    target: AutoMovieMotionHumanAuditTangleModelTarget,
  ): number => {
    let worst: number = 0;
    for (const depth of beyond(placed, target)) worst = Math.max(worst, depth);
    return worst;
  };
}
