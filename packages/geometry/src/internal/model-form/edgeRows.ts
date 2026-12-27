import type { IAutoMovieModelEdge } from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { roundSegments } from "./roundSegments";

/**
 * The corners of the arc that takes the place of an edge, from one face to the other: how far
 * each lies from the first face and from the second one.
 */
export function edgeRows(
  { radius, segments = roundSegments(radius, 90, {
    turn: 90,
  }) }: IAutoMovieModelEdge,
): readonly IRow[] {
  if (!Number.isSafeInteger(segments) || segments < 1 || segments > MAX_ROWS)
    throw new RangeError(`An edge has from 1 to ${MAX_ROWS} rows`);
  return Array.from({ length: segments + 1 }, (_, row): IRow => {
    // Both ends lie on the faces themselves.
    const angle: number = (row / segments) * (Math.PI / 2);
    return {
      first: row === 0 ? 0 : row === segments ? radius : radius * (1 - cosBinary64(angle)),
      second: row === 0 ? radius : row === segments ? 0 : radius * (1 - sinBinary64(angle)),
    };
  });
}

interface IRow {
  readonly first: number;
  readonly second: number;
}

const MAX_ROWS: number = 64;
