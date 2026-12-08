import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadTapeSource,
} from "@automovie/interface";

import { humanHeadTapeStationPrepare } from "../head-tape-station/humanHeadTapeStationPrepare";

/**
 * Construct a plane from actual anterior/posterior original points.
 *
 * @evidence contracts/common.md#principled-implementation Actual phase0 and pi source points define the sagittal plane; equal heights produce the horizontal member explicitly.
 * @evidence contracts/common.md#clear-and-simple-design One plane record supplies all subsequent phase queries.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Refuses invalid source stations, reversed heights or nonpositive sagittal span instead of moving anchors.
 * @evidence contracts/common.md#meaningful-documentation The authored head frame, physical heights and front-higher premise are explicit.
 * @evidence contracts/performance.md#efficient-algorithms Two native value queries and constant scalar arithmetic.
 * @evidence contracts/performance.md#reuse-equivalent-work Both queries borrow the same admitted original reader.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources Returns fixed-size numeric data only.
 */
export function humanHeadTapeSourcePlane(
  reader: IAutoMovieHumanHeadTapeSource.IReader,
  front: number,
  back: number,
): IAutoMovieHumanHeadTapeSource.IPlane {
  if (
    front < back || back < reader.source.domain[0] || front > reader.source.domain[1]
  )
    throw new Error(
      "Head tape needs ordered original stations inside its domain",
    );
  const p: AutoMovieVector3Tuple = humanHeadTapeStationPrepare(
    reader,
    front,
  ).point(0);
  const q: AutoMovieVector3Tuple = humanHeadTapeStationPrepare(
    reader,
    back,
  ).point(Math.PI);
  if (p[0] <= q[0] || p[1] < q[1])
    throw new Error(
      "Head tape has no front-higher positive sagittal anchor span",
    );
  const b: number = (p[1] - q[1]) / (p[0] - q[0]);
  return {
    a: p[1] - b * p[0],
    b,
    front: p,
    back: q,
    range: { start: back, end: front },
  };
}
