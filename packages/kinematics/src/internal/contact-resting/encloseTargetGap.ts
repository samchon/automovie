import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryPolynomialRootsOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Build a certified Euclidean distance lower bound over any subinterval `[from, to]` of
 * `interval` for an uncarried, unparted root-link target moving on cubic root curves,
 * together with its interior cubic knot times.
 *
 * Returns `null` when the target is carried, parted, repeating, missing curves, or not
 * covered continuously across `interval`.
 */
export function encloseTargetGap(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  frameTransform: IAutoMovieRigidTransform,
  localPoint: IAutoMovieVector3,
  ownAt: IAutoMovieVector3,
  interval: IAutoMovieMotionInterval,
): {
  readonly enclose: (from: number, to: number) => number | null;
  readonly cuts: readonly number[];
} | null {
  const relevant: IAutoMovieResolvedPieces[] = [];
  for (const piece of pieces) {
    if (piece.body !== body) continue;
    const overlaps: boolean = interval.start === interval.end
      ? piece.interval.start <= interval.start && interval.start <= piece.interval.end
      : piece.interval.start < interval.end && piece.interval.end > interval.start;
    if (!overlaps) continue;
    if (
      piece.holder >= 0 ||
      (piece.parted !== undefined && piece.parted.length > 0) ||
      piece.place === null ||
      piece.place.repeats !== undefined
    )
      return null;
    relevant.push(piece);
  }
  if (relevant.length === 0) return null;
  relevant.sort((a, b) => a.interval.start - b.interval.start);
  if (relevant[0]!.interval.start > interval.start) return null;
  let coveredEnd: number = relevant[0]!.interval.end;
  for (let i = 1; i < relevant.length; ++i) {
    if (relevant[i]!.interval.start > coveredEnd) return null;
    if (relevant[i]!.interval.end > coveredEnd) coveredEnd = relevant[i]!.interval.end;
  }
  if (coveredEnd < interval.end) return null;

  const armRadius: number =
    AutoMovieGeometryVector3.length(frameTransform.position) +
    AutoMovieGeometryVector3.length(localPoint);
  const cutSet = new Set<number>();
  for (const piece of relevant) {
    if (piece.interval.start > interval.start && piece.interval.start < interval.end)
      cutSet.add(piece.interval.start);
    if (piece.interval.end > interval.start && piece.interval.end < interval.end)
      cutSet.add(piece.interval.end);
    const { times } = piece.place!;
    for (let i = 0; i < times.length; ++i) {
      const t = times[i]!;
      if (t > interval.start && t < interval.end) cutSet.add(t);
    }
  }
  const cuts: readonly number[] = [...cutSet].sort((a, b) => a - b);

  const enclose = (from: number, to: number): number | null => {
    if (to < from) return null;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    const includePoint = (x: number, y: number, z: number): void => {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    };
    const includeCurve = (curve: IAutoMovieStagedCurve, a: number, b: number): void => {
      const { times, coefficients, terminal } = curve;
      const lastIdx = times.length - 1;
      if (a < times[0]!)
        includePoint(coefficients[0]!, coefficients[4]!, coefficients[8]!);
      if (b >= times[lastIdx]!) {
        if (terminal !== undefined) {
          includePoint(terminal[0]!, terminal[1]!, terminal[2]!);
        } else if (lastIdx > 0) {
          const base = 12 * (lastIdx - 1);
          const span = times[lastIdx]! - times[lastIdx - 1]!;
          includePoint(
            AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, base, span),
            AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, base + 4, span),
            AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, base + 8, span),
          );
        }
      }
      for (let seg = 0; seg < lastIdx; ++seg) {
        const t0 = times[seg]!;
        const t1 = times[seg + 1]!;
        if (t1 < a || t0 > b) continue;
        const u0 = Math.max(0, a - t0);
        const u1 = Math.min(t1 - t0, b - t0);
        if (u1 < u0) continue;
        const base = 12 * seg;
        for (let axis = 0; axis < 3; ++axis) {
          const off = base + 4 * axis;
          const c0 = coefficients[off]!;
          const c1 = coefficients[off + 1]!;
          const c2 = coefficients[off + 2]!;
          const c3 = coefficients[off + 3]!;
          let lo = c0 + u0 * (c1 + u0 * (c2 + u0 * c3));
          let hi = lo;
          const v1 = c0 + u1 * (c1 + u1 * (c2 + u1 * c3));
          if (v1 < lo) lo = v1;
          if (v1 > hi) hi = v1;
          if (u1 > u0 && (c2 !== 0 || c3 !== 0)) {
            for (const root of AutoMovieGeometryPolynomialRootsOperations.quadraticRoots(3 * c3, 2 * c2, c1)) {
              if (root > u0 && root < u1) {
                const vr = c0 + root * (c1 + root * (c2 + root * c3));
                if (vr < lo) lo = vr;
                if (vr > hi) hi = vr;
              }
            }
          }
          if (axis === 0) {
            if (lo < minX) minX = lo;
            if (hi > maxX) maxX = hi;
          } else if (axis === 1) {
            if (lo < minY) minY = lo;
            if (hi > maxY) maxY = hi;
          } else {
            if (lo < minZ) minZ = lo;
            if (hi > maxZ) maxZ = hi;
          }
        }
      }
    };

    for (const piece of relevant) {
      const a = Math.max(from, piece.interval.start);
      const b = Math.min(to, piece.interval.end);
      if (b < a) continue;
      includeCurve(piece.place!, a, b);
    }
    if (minX > maxX || minY > maxY || minZ > maxZ) return null;
    const scale = Math.max(
      1,
      Math.abs(minX),
      Math.abs(maxX),
      Math.abs(minY),
      Math.abs(maxY),
      Math.abs(minZ),
      Math.abs(maxZ),
      Math.abs(ownAt.x),
      Math.abs(ownAt.y),
      Math.abs(ownAt.z),
      armRadius,
    );
    const margin = ROUNDING * scale;
    const dx = ownAt.x < minX - margin
      ? minX - margin - ownAt.x
      : ownAt.x > maxX + margin
        ? ownAt.x - (maxX + margin)
        : 0;
    const dy = ownAt.y < minY - margin
      ? minY - margin - ownAt.y
      : ownAt.y > maxY + margin
        ? ownAt.y - (maxY + margin)
        : 0;
    const dz = ownAt.z < minZ - margin
      ? minZ - margin - ownAt.z
      : ownAt.z > maxZ + margin
        ? ownAt.z - (maxZ + margin)
        : 0;
    const boxDist = AutoMovieGeometryMath.hypot(dx, dy, dz);
    return Math.max(0, boxDist - armRadius - margin);
  };

  return { enclose, cuts };
}

/** Outward rounding allowance for cubic extrema and triangle-inequality distance bounds. */
const ROUNDING: number = 64 * Number.EPSILON;
