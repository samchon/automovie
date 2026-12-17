import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { prepareHumanBodyWeightSampleKernel } from "./prepareHumanBodyWeightSampleKernel";

/**
 * Interpolate registered body samples with Wendland's (1995) compact C2
 * positive-definite radial kernel `(1 - d / R)^4 (4 d / R + 1)` over the 32
 * nearest donors.
 *
 * Delegates to the flat iterative typed-array k-d tree in
 * `prepareHumanBodyWeightSampleKernel` while preserving the concrete
 * `Map<AutoMovieSkinJoint, number>` row contract for direct callers.
 *
 * @param positions Registered template xyz triples in metres.
 * @param add Accumulate a fraction of one source row into the destination.
 * @param affinity Directional support of a donor for the destination normal.
 * @returns A synchronous reader that leaves the row empty without support.
 */
export function prepareHumanBodyWeightSamples(
  positions: ArrayLike<number>,
  add: (
    row: Map<AutoMovieSkinJoint, number>,
    vertex: number,
    share: number,
  ) => void,
  affinity: (vertex: number, normal: AutoMovieVector3Tuple) => number,
): (
  point: AutoMovieVector3Tuple,
  row: Map<AutoMovieSkinJoint, number>,
  normal: AutoMovieVector3Tuple,
) => void {
  return prepareHumanBodyWeightSampleKernel<Map<AutoMovieSkinJoint, number>>(
    positions,
    add,
    affinity,
  );
}
