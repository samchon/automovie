import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstraintError,
  IAutoMovieFontGlyph,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { orient2d } from "../binary64/orient2d";
import { placeInRing } from "../planar-outline/placeInRing";
import { boundCoveredRegions } from "../planar-region/boundCoveredRegions";
import { planarRingCrossingFailure } from "../planar-region/planarRingCrossingFailure";
import type { IRegionsOfGlyphRegionsEntry } from "./IRegionsOfGlyphRegionsEntry";
import { codePointName } from "./codePointName";
import { flattenQuadratic } from "./flattenQuadratic";
import { glyphNeighbours } from "./glyphNeighbours";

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
  placementBudget: number = 0,
): IAutoMovieResult<IAutoMoviePlanarRegion[], IAutoMovieConstraintError, null> {
  const rings: IAutoMovieVector2[][] = [];
  for (const contour of glyph.contours) {
    const ring: IAutoMovieVector2[] = [];
    for (const segment of contour) {
      let points: AutoMovieVector2Tuple[];
      try {
        const start: AutoMovieVector2Tuple = [segment.start[0] * scale, segment.start[1] * scale];
        const control: AutoMovieVector2Tuple = [segment.control[0] * scale, segment.control[1] * scale];
        const end: AutoMovieVector2Tuple = [segment.end[0] * scale, segment.end[1] * scale];
        let budget: number = tolerance;
        if (placementBudget !== 0 || scale !== 1) {
          // A convex combination cannot amplify a control error. Include
          // the two coordinates' products and the local part of adding a
          // placement. The flattening operation bounds its own samples.
          const size: number = Math.max(
            Math.abs(start[0]), Math.abs(start[1]), Math.abs(control[0]),
            Math.abs(control[1]), Math.abs(end[0]), Math.abs(end[1]),
          );
          const local: number = 8 * (Number.EPSILON * size + Number.MIN_VALUE);
          if (local >= tolerance || placementBudget >= tolerance - local)
            throw new RangeError("Scaling the contour consumes the chord tolerance.");
          budget = adjacentFloat64(adjacentFloat64(tolerance - local, false) - placementBudget, false);
          if (budget <= 0) throw new RangeError("The remaining chord tolerance is too small.");
        }
        points = flattenQuadratic(start, control, end, budget);
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return {
          success: false,
          value: null,
          errors: [{
            domain: "constraint",
            kind: "range",
            severity: "error",
            path: "$input.contours",
            value: { glyph: glyph.codePoint, scale, tolerance },
            expected: "A scaled outline whose chords fit in a binary64 point array",
            reason: `Glyph ${codePointName(glyph.codePoint)} is left out: ${error.message}`,
            fix: "Reduce the type size or increase the chord tolerance.",
          }],
        };
      }
      // The end is the next segment's start; closure is implicit.
      for (let i: number = 0; i + 1 < points.length; ++i) {
        const [x, y] = points[i]!;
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
    if (ring.length < 3) continue;
    const a = ring[0]!, b = ring[1]!;
    // Signed area can vanish for a crossing contour that still has ink.
    if (ring.some((p) => orient2d(a.x, a.y, b.x, b.y, p.x, p.y) !== 0)) rings.push(ring);
  }
  const neighbours = rings.some((ring) => planarRingCrossingFailure(ring, "contour") !== null)
    ? null
    : glyphNeighbours(rings);
  if (neighbours === null) {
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

  // For a simple ring the leftmost, then lowest corner is convex. Its
  // turn gives the winding even when the area underflows or overflows.
  const signs: number[] = rings.map((ring, index): number => {
    const candidates: number[] = neighbours[index]!;
    let count: number = 0;
    for (const at of candidates)
      if (placeInRing(ring[0]!, rings[at]!) > 0) candidates[count++] = at;
    candidates.length = count;
    let first: number = 0;
    for (let i: number = 1; i < ring.length; ++i) {
      const p: IAutoMovieVector2 = ring[i]!;
      const q: IAutoMovieVector2 = ring[first]!;
      if (p.x < q.x || (p.x === q.x && p.y < q.y)) first = i;
    }
    const a: IAutoMovieVector2 = ring[(first + ring.length - 1) % ring.length]!;
    const b: IAutoMovieVector2 = ring[first]!;
    const c: IAutoMovieVector2 = ring[(first + 1) % ring.length]!;
    return Math.sign(orient2d(a.x, a.y, b.x, b.y, c.x, c.y));
  });
  const outers = new Map<number, IRegionsOfGlyphRegionsEntry>();
  const holes: number[] = [];
  for (const [index, ring] of rings.entries()) {
    let outside = 0;
    for (const at of neighbours[index]!) outside += signs[at]!;
    if (outside === 0) outers.set(index, { outer: ring, holes: [] });
    else if (outside + (signs[index]!) === 0) holes.push(index);
  }
  // Disjoint boundaries make the containers a chain. The deepest outer
  // owns the hole, regardless of the declaration order or area scale.
  for (const index of holes) {
    let parent: IRegionsOfGlyphRegionsEntry | undefined;
    let deepest: number = -1;
    for (const at of neighbours[index]!) {
      const candidate = outers.get(at);
      const depth: number = neighbours[at]!.length;
      if (candidate && depth > deepest) {
        parent = candidate;
        deepest = depth;
      }
    }
    parent?.holes.push(rings[index]!);
  }
  return { success: true, value: [...outers.values()] };
}
