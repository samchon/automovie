import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/** Whether any coordinate of calculated vectors overflowed to an infinity. */
export function overflowsCurveVectors(
  vectors: readonly Readonly<AutoMovieVector3Tuple>[],
): boolean {
  return vectors.some((vector: Readonly<AutoMovieVector3Tuple>): boolean =>
    vector.some(overflowsBinary64),
  );
}
