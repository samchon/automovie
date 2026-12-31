import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMirror } from "./IMirror";

/**
 * Factor on a number of an attitude along a way in the image.
 *
 * Its bank is a turn about the way and its heading one about the upright. A mirror turns both
 * over, and a heading stays as it is where the upright is what the mirror turns over.
 *
 * @param segments The place of the number, which names its field.
 */
export function mirrorLean(
  { hand, signs }: {
    readonly hand: IMirror["hand"];
    readonly signs: Pick<IAutoMovieVector3, "y">;
  },
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
): number {
  return segments.includes("heading") ? hand * signs.y : hand;
}
