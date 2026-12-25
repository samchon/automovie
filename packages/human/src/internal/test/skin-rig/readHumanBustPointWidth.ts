import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanBodyMeasures, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Straight breadth between the left and right breast mound apices on the bust
 * cross-section, mm, or `noMark` where the skin carries no breast mound on both
 * sides (male chests and flat female chests without bilateral radial prominence).
 *
 * The breast mound projects radially from the ribcage ellipse, so Cartesian
 * `max(z)` shifts medially toward the sternum on curved chests. Fitting the
 * anterior ribcage ellipse from the lateral breadth (`x` axis) and midline
 * sternum (`x = 0`, intersected against straddling contour edges when present)
 * and taking the parabolically refined radial excess peak on each signed side
 * independently recovers the anatomical bust-point separation directly from the
 * skin contour.
 */
export function readHumanBustPointWidth(
  section: {
    readonly points: readonly IAutoMovieVector3[];
    readonly chords?: readonly (readonly [number, number])[];
  },
  sex: IAutoMovieHumanBodyMeasures["sex"],
  noMark: string,
): number | string {
  if (sex !== "female" || section.points.length < 4) return noMark;
  let [zMin, zMax]: [number, number] = [Infinity, -Infinity];
  for (const p of section.points) {
    if (p.z < zMin) zMin = p.z;
    if (p.z > zMax) zMax = p.z;
  }
  const zMid: number = (zMin + zMax) / 2;
  const anterior: readonly IAutoMovieVector3[] = section.points.filter((p) => p.z > zMid);
  if (anterior.length < 4) return noMark;

  // Prefer intersecting the anterior midline (x = 0) against straddling section edges.
  let sternumZ: number | null = null;
  if (section.chords && section.chords.length > 0) {
    for (const [ia, ib] of section.chords) {
      const a: IAutoMovieVector3 | undefined = section.points[ia];
      const b: IAutoMovieVector3 | undefined = section.points[ib];
      if (!a || !b) continue;
      if ((a.x <= 0 && b.x >= 0) || (a.x >= 0 && b.x <= 0)) {
        const dx: number = b.x - a.x;
        const zCross: number = Math.abs(dx) > 1e-12
          ? a.z + ((0 - a.x) / dx) * (b.z - a.z)
          : Math.max(a.z, b.z);
        if (zCross > zMid && (sternumZ === null || zCross > sternumZ)) sternumZ = zCross;
      }
    }
  }
  if (sternumZ === null) {
    // Fall back to interpolating between the closest anterior points straddling x = 0, else nearest point.
    let bestNeg: IAutoMovieVector3 | null = null;
    let bestPos: IAutoMovieVector3 | null = null;
    for (const p of anterior) {
      if (p.x <= 0 && (bestNeg === null || p.x > bestNeg.x)) bestNeg = p;
      if (p.x >= 0 && (bestPos === null || p.x < bestPos.x)) bestPos = p;
    }
    if (bestNeg !== null && bestPos !== null && bestPos.x - bestNeg.x > 1e-12) {
      sternumZ = bestNeg.z + ((0 - bestNeg.x) / (bestPos.x - bestNeg.x)) * (bestPos.z - bestNeg.z);
    } else {
      const sternum: IAutoMovieVector3 = anterior.reduce((best, p) =>
        (Math.abs(p.x) < Math.abs(best.x) ? p : best));
      sternumZ = sternum.z;
    }
  }
  const z0: number = (zMin + sternumZ) / 2;

  const sideApexX = (side: 1 | -1): number | null => {
    const quadrant: readonly { readonly deg: number; readonly r: number }[] = section.points
      .filter((p) => side * p.x >= -1e-6 && p.z >= z0 - 1e-6)
      .map((p) => {
        const sx: number = Math.max(0, side * p.x);
        return {
          deg: AutoMovieGeometryMath.atan2(p.z - z0, sx) * 180 / Math.PI,
          r: AutoMovieGeometryMath.hypot(sx, p.z - z0),
        };
      })
      .sort((a, b) => a.deg - b.deg);
    if (quadrant.length < 4) return null;
    const radiusAt = (deg: number): number => {
      const next: number = quadrant.findIndex((p) => p.deg >= deg);
      if (next < 0) return quadrant[quadrant.length - 1]!.r;
      if (next === 0) return quadrant[0]!.r;
      const prev: { readonly deg: number; readonly r: number } = quadrant[next - 1]!;
      const curr: { readonly deg: number; readonly r: number } = quadrant[next]!;
      const span: number = curr.deg - prev.deg;
      const share: number = span > 0 ? (deg - prev.deg) / span : 0;
      return prev.r + share * (curr.r - prev.r);
    };
    const aFront: number = radiusAt(0);
    const bFront: number = sternumZ - z0 > 0 && section.chords && section.chords.length > 0
      ? sternumZ - z0
      : radiusAt(90);
    if (!(aFront > 0) || !(bFront > 0)) return null;
    const excess: number[] = [];
    for (let deg: number = 0; deg <= 90; ++deg) {
      const rad: number = deg * Math.PI / 180;
      const base: number = 1 / AutoMovieGeometryMath.hypot(
        AutoMovieGeometryMath.cos(rad) / aFront,
        AutoMovieGeometryMath.sin(rad) / bFront,
      );
      excess.push(radiusAt(deg) - base);
    }
    let bestDeg: number = 15;
    for (let deg: number = 16; deg <= 78; ++deg)
      if (excess[deg]! > excess[bestDeg]!) bestDeg = deg;
    if (excess[bestDeg]! < 2) return null;
    const leftVal: number = excess[bestDeg - 1]!;
    const midVal: number = excess[bestDeg]!;
    const rightVal: number = excess[bestDeg + 1]!;
    const denom: number = leftVal - 2 * midVal + rightVal;
    const shift: number = denom < -1e-9 ? Math.max(-0.5, Math.min(0.5, 0.5 * (leftVal - rightVal) / denom)) : 0;
    const peakDeg: number = bestDeg + shift;
    return side * radiusAt(peakDeg) * AutoMovieGeometryMath.cos(peakDeg * Math.PI / 180);
  };

  const leftApex: number | null = sideApexX(1);
  const rightApex: number | null = sideApexX(-1);
  if (leftApex === null || rightApex === null) return noMark;
  return leftApex - rightApex;
}
