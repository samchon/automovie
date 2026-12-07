import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import type { Target as AutoMovieMotionHumanAuditTangleModelTarget } from "./Target";
import { reference as autoMovieMotionHumanAuditTangleModelReference } from "./reference";

/**
 * How deep each probe of segment `i` lies in segment `j` beyond its own
 * reference depth there (`reference`).
 * Parameter m: The body's model.
 * Parameter i: The segment whose probes are read.
 * Parameter j: The segment they are read in.
 * Returns: The reader, at segment `i`'s placement and segment `j`'s depth
 * reader of the same pose (`prepareMotionHumanAuditDepths` of the part's
 * shapes), of metres per probe; zero or less where it lies no deeper. An
 * array of the probes' length receives each probe's room in `j`, for a caller
 * that certifies how long the pair stays clear; not filled when absent.
 */
export function prepareBeyond(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  i: number,
  j: number,
): (
  placed: IAutoMovieMotionHumanColliders.IPlaced,
  target: AutoMovieMotionHumanAuditTangleModelTarget,
  room?: Float64Array,
) => Float64Array {
  const { probes }: IAutoMovieMotionHumanAuditTangleModel.IPart = m.parts[i]!;
  const baseline: Float64Array = autoMovieMotionHumanAuditTangleModelReference(
    m,
    i,
    j,
  );
  return (
    placed: IAutoMovieMotionHumanColliders.IPlaced,
    target: AutoMovieMotionHumanAuditTangleModelTarget,
    room?: Float64Array,
  ): Float64Array => {
    const depths: Float64Array = target(probes, placed, room);
    for (let k: number = 0; k < depths.length; k++)
      depths[k] = depths[k]! - baseline[k]!;
    return depths;
  };
}
