import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstraintError,
  IAutoMovieFontGlyph,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import { boundCoveredRegions } from "../planar-region/boundCoveredRegions";
import { planarRingCrossingFailure } from "../planar-region/planarRingCrossingFailure";
import type { IRegionsOfGlyphRegionsEntry } from "./IRegionsOfGlyphRegionsEntry";
import { codePointName } from "./codePointName";
import { flattenQuadratic } from "./flattenQuadratic";
import { ringsMeet } from "./ringsMeet";

/**
 * Flatten the contours of a glyph and bound its ink, which is every place that
 * they wind around, by the nonzero rule of font outlines. Strokes that cross
 * each other or themselves join into one shape.
 *
 * A contour that flattens to a point or a line encloses nothing and is left
 * out. Ink that hangs together in one corner only has no width there and is
 * refused.
 *
 * @reference ISO/IEC 14496-22, chapter "TrueType fundamentals", which fills a
 *   point whose winding number is not zero.
 */
export function regionsOfGlyph(
  glyph: IAutoMovieFontGlyph,
  scale: number,
  tolerance: number,
): IAutoMovieResult<IAutoMoviePlanarRegion[], IAutoMovieConstraintError, null> {
  const rings: IAutoMovieVector2[][] = [];
  for (const contour of glyph.contours) {
    const ring: IAutoMovieVector2[] = [];
    for (const segment of contour) {
      const points: AutoMovieVector2Tuple[] = flattenQuadratic(
        [segment.start[0] * scale, segment.start[1] * scale],
        [segment.control[0] * scale, segment.control[1] * scale],
        [segment.end[0] * scale, segment.end[1] * scale],
        tolerance,
      );
      // The end is the next segment's start; closure is implicit.
      for (const [x, y] of points.slice(0, -1)) {
        const last: IAutoMovieVector2 | undefined = ring.at(-1);
        if (last?.x !== x || last.y !== y) ring.push({ x, y });
      }
    }
    while (
      ring.length > 1 &&
      ring[0]!.x === ring.at(-1)!.x &&
      ring[0]!.y === ring.at(-1)!.y
    )
      ring.pop();
    if (ring.length >= 3) rings.push(ring);
  }

  if (
    rings.some(
      (ring: IAutoMovieVector2[], index: number): boolean =>
        planarRingCrossingFailure(ring, "contour") !== null ||
        rings
          .slice(index + 1)
          .some((other: IAutoMovieVector2[]): boolean => ringsMeet(ring, other)),
    )
  ) {
    const joined: ReturnType<typeof boundCoveredRegions> = boundCoveredRegions(
      rings,
      rings.map((): number => 0),
      1,
      ([winding]: readonly number[]): boolean => winding !== 0,
    );
    return joined.success
      ? { success: true, value: joined.value }
      : {
          success: false,
          value: null,
          errors: joined.errors.map(
            ({ reason, value }): IAutoMovieConstraintError => ({
              domain: "constraint",
              kind: "topology",
              severity: "error",
              path: "$input.contours",
              value: { glyph: glyph.codePoint, outline: value },
              expected: "Contours whose joined ink has width everywhere",
              reason: `Glyph ${codePointName(glyph.codePoint)} is left out: ${reason}`,
              fix: "Correct the outline of the glyph or use another font for this text.",
            }),
          ),
        };
  }

  // Apart from each other, a ring bounds ink when it alone has ink on one side.
  const areas: number[] = rings.map((ring: IAutoMovieVector2[]): number =>
    measurePlanarArea(ring),
  );
  const outers: { area: number; region: IRegionsOfGlyphRegionsEntry }[] = [];
  const holes: IAutoMovieVector2[][] = [];
  for (const [index, ring] of rings.entries()) {
    const outside: number = rings.reduce(
      (sum: number, other: IAutoMovieVector2[], at: number): number =>
        at !== index && pointInPlanarRing(ring[0]!, other)
          ? sum + Math.sign(areas[at]!)
          : sum,
      0,
    );
    if (outside === 0)
      outers.push({
        area: Math.abs(areas[index]!),
        region: { outer: ring, holes: [] },
      });
    else if (outside + Math.sign(areas[index]!) === 0) holes.push(ring);
  }
  // A hole belongs to the smallest outer ring around it.
  const bySize: typeof outers = [...outers].sort(
    (a, b): number => a.area - b.area,
  );
  for (const hole of holes)
    bySize
      .find(({ region }): boolean => pointInPlanarRing(hole[0]!, region.outer))!
      .region.holes.push(hole);
  return {
    success: true,
    value: outers.map(({ region }): IAutoMoviePlanarRegion => region),
  };
}
