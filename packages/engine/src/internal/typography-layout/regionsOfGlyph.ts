import type {
  AutoMovieVector2Tuple,
  IAutoMovieFontGlyph,
  IAutoMovieFontSegment,
  IAutoMoviePlanarRegion,
  IAutoMovieProfilePoint,
} from "@automovie/interface";

import type { IRegionsOfGlyphRegionsEntry } from "./IRegionsOfGlyphRegionsEntry";
import { flattenQuadratic } from "./flattenQuadratic";
import { inside } from "./inside";
import { ringsMeet } from "./ringsMeet";

export function regionsOfGlyph(
  glyph: IAutoMovieFontGlyph,
  scale: number,
  tolerance: number,
): IAutoMoviePlanarRegion[] {
  const label: string = `U+${glyph.codePoint.toString(16).toUpperCase().padStart(4, "0")} "${String.fromCodePoint(glyph.codePoint)}"`;
  const rings: AutoMovieVector2Tuple[][] = glyph.contours.map(
    (contour: IAutoMovieFontSegment[]): AutoMovieVector2Tuple[] => {
      const ring: AutoMovieVector2Tuple[] = [];
      for (const segment of contour) {
        const points: AutoMovieVector2Tuple[] = flattenQuadratic(
          [segment.start[0] * scale, segment.start[1] * scale],
          [segment.control[0] * scale, segment.control[1] * scale],
          [segment.end[0] * scale, segment.end[1] * scale],
          tolerance,
        );
        // The end is the next segment's start; closure is implicit.
        for (const point of points.slice(0, -1)) {
          const last: AutoMovieVector2Tuple | undefined = ring[ring.length - 1];
          if (
            last === undefined ||
            last[0] !== point[0] ||
            last[1] !== point[1]
          )
            ring.push(point);
        }
      }
      const head: AutoMovieVector2Tuple | undefined = ring[0];
      const tail: AutoMovieVector2Tuple | undefined = ring[ring.length - 1];
      if (ring.length > 1 && head![0] === tail![0] && head![1] === tail![1])
        ring.pop();
      if (ring.length < 3)
        throw new Error(
          `Glyph ${label} has a contour that flattens to fewer than three points`,
        );
      return ring;
    },
  );

  for (let a: number = 0; a < rings.length; ++a)
    for (let b: number = a + 1; b < rings.length; ++b)
      if (ringsMeet(rings[a]!, rings[b]!))
        throw new Error(
          `Glyph ${label} has contours that touch or cross; the triangulator refuses them rather than repairing them`,
        );

  // Nesting depth by containment of each ring's first point.
  const depth: number[] = rings.map(
    (ring: AutoMovieVector2Tuple[], index: number): number =>
      rings.filter(
        (other: AutoMovieVector2Tuple[], at: number): boolean =>
          at !== index && inside(ring[0]!, other),
      ).length,
  );
  const regions: Map<number, IRegionsOfGlyphRegionsEntry> = new Map();
  function points(ring: AutoMovieVector2Tuple[]): IAutoMovieProfilePoint[] {
    return ring.map(
      ([x, y]: AutoMovieVector2Tuple): IAutoMovieProfilePoint => ({ x, y }),
    );
  }
  rings.forEach((ring: AutoMovieVector2Tuple[], index: number): void => {
    if (depth[index]! % 2 === 0)
      regions.set(index, { outer: points(ring), holes: [] });
  });
  rings.forEach((ring: AutoMovieVector2Tuple[], index: number): void => {
    if (depth[index]! % 2 === 0) return;
    const parent: number = rings.findIndex(
      (other: AutoMovieVector2Tuple[], at: number): boolean =>
        depth[at] === depth[index]! - 1 && inside(ring[0]!, other),
    );
    regions.get(parent)!.holes.push(points(ring));
  });
  return [...regions.values()];
}
