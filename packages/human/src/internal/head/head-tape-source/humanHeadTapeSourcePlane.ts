import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadTapeSource,
} from "@automovie/interface";

import { humanHeadTapeStationPrepare } from "../head-tape-station/humanHeadTapeStationPrepare";

/**
 * Construct a plane from actual anterior/posterior original points.
 */
export function humanHeadTapeSourcePlane(
  reader: IAutoMovieHumanHeadTapeSource.IReader,
  front: number,
  back: number,
): IAutoMovieHumanHeadTapeSource.IPlane {
  if (
    front < back ||
      back < reader.source.domain[0] ||
      front > reader.source.domain[1]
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
