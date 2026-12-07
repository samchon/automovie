import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanNeckSource,
} from "@automovie/interface";

import { humanNeckSourceEven } from "./humanNeckSourceEven";
import { humanNeckSourceOdd } from "./humanNeckSourceOdd";

/**
 * Evaluate the original harmonic authoring row, before any interpolation.
 *
 * @evidence contracts/common.md#principled-implementation Uses the prior's original cosine forward/height and sine lateral definitions with their declared scale and translation.
 * @evidence contracts/common.md#clear-and-simple-design A point evaluator is shared with the transitional chain adapter; no second shape formula is introduced.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Reads no emitted geometry or reference and applies no endpoint clamp.
 * @evidence contracts/common.md#meaningful-documentation Names authoring phase and calibration-mm output, distinct from an interpolated skin.
 * @evidence contracts/performance.md#efficient-algorithms Linear work in the fixed harmonic count.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work One synchronous point read coordinates no requests or cache.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns one owned tuple without retaining source data.
 */
export function humanNeckSourcePoint(
  row: IAutoMovieHumanNeckSource.IRow,
  phase: number,
): AutoMovieVector3Tuple {
  return [
    row.origin[0] + row.depth * humanNeckSourceEven(row.ring.x, phase),
    row.origin[1] + row.scale * humanNeckSourceEven(row.ring.y, phase),
    row.origin[2] + row.width * humanNeckSourceOdd(row.ring.z, phase),
  ];
}
