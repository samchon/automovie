import { cutOutline } from "../motion-measuring/cutOutline";

/**
 * Part the area of an outline into triangles.
 *
 * The admission of a rig tells an outline that crosses itself, whose parts are taken, and one
 * without an area, which is the flat fan of its corners.
 */
export function partOutline(
  outline: readonly Point[],
): readonly (readonly [Point, Point, Point])[] {
  const cut = cutOutline(outline);
  return cut.length
    ? cut
    : outline.slice(2).map(
        (corner, index) => [outline[0]!, outline[index + 1]!, corner] as const,
      );
}

type Point = readonly [number, number];
