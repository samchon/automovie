import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstraintError,
  IAutoMovieFontGlyph,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { placeInRing } from "../planar-outline/placeInRing";
import { ringsMeet } from "../planar-outline/ringsMeet";
import { boundCoveredRegions } from "../planar-region/boundCoveredRegions";
import { planarRingCrossingFailure } from "../planar-region/planarRingCrossingFailure";
import type { IRegionsOfGlyphRegionsEntry } from "./IRegionsOfGlyphRegionsEntry";
import { codePointName } from "./codePointName";
import { flattenQuadratic } from "./flattenQuadratic";

/**
 * Flatten the contours of a glyph and bound its ink, which is every place that
 * they wind around, by the nonzero rule of font outlines. Strokes that cross
 * each other or themselves join into one shape.
 *
 * A contour that flattens to a point or a line encloses nothing and is left
 * out.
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

  let crosses: boolean = false;
  for (let index: number = 0; index < rings.length && !crosses; ++index) {
    const ring: IAutoMovieVector2[] = rings[index]!;
    if (planarRingCrossingFailure(ring, "contour") !== null) {
      crosses = true;
      break;
    }
    for (let j: number = index + 1; j < rings.length; ++j) {
      if (ringsMeet(ring, rings[j]!)) {
        crosses = true;
        break;
      }
    }
  }
  if (crosses) {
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
  const ringCount: number = rings.length;
  const areas: Float64Array = new Float64Array(ringCount);
  const boxes: Float64Array = new Float64Array(4 * ringCount);
  for (let i: number = 0; i < ringCount; ++i) {
    const ring: IAutoMovieVector2[] = rings[i]!;
    areas[i] = measurePlanarArea(ring);
    let minX: number = Infinity;
    let maxX: number = -Infinity;
    let minY: number = Infinity;
    let maxY: number = -Infinity;
    for (let k: number = 0; k < ring.length; ++k) {
      const p: IAutoMovieVector2 = ring[k]!;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const base: number = 4 * i;
    boxes[base] = minX;
    boxes[base + 1] = maxX;
    boxes[base + 2] = minY;
    boxes[base + 3] = maxY;
  }
  const outers: { area: number; index: number; region: IRegionsOfGlyphRegionsEntry }[] = [];
  const holes: IAutoMovieVector2[][] = [];
  for (let index: number = 0; index < ringCount; ++index) {
    const ring: IAutoMovieVector2[] = rings[index]!;
    const p0: IAutoMovieVector2 = ring[0]!;
    let outside: number = 0;
    for (let at: number = 0; at < ringCount; ++at) {
      if (at === index) continue;
      const base: number = 4 * at;
      if (
        p0.x < boxes[base]! ||
        p0.x > boxes[base + 1]! ||
        p0.y < boxes[base + 2]! ||
        p0.y > boxes[base + 3]!
      )
        continue;
      if (placeInRing(p0, rings[at]!) > 0) outside += Math.sign(areas[at]!);
    }
    if (outside === 0)
      outers.push({
        area: Math.abs(areas[index]!),
        index,
        region: { outer: ring, holes: [] },
      });
    else if (outside + Math.sign(areas[index]!) === 0) holes.push(ring);
  }
  // A hole belongs to the smallest outer ring around it.
  const bySize: typeof outers = [...outers].sort(
    (a, b): number => a.area - b.area,
  );
  for (let h: number = 0; h < holes.length; ++h) {
    const hole: IAutoMovieVector2[] = holes[h]!;
    const p0: IAutoMovieVector2 = hole[0]!;
    for (let o: number = 0; o < bySize.length; ++o) {
      const entry = bySize[o]!;
      const base: number = 4 * entry.index;
      if (
        p0.x < boxes[base]! ||
        p0.x > boxes[base + 1]! ||
        p0.y < boxes[base + 2]! ||
        p0.y > boxes[base + 3]!
      )
        continue;
      if (placeInRing(p0, entry.region.outer) > 0) {
        entry.region.holes.push(hole);
        break;
      }
    }
  }
  return {
    success: true,
    value: outers.map(({ region }): IAutoMoviePlanarRegion => region),
  };
}
