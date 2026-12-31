import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Measure a point, a segment or a convex polygon in a plane, two numbers a corner.
 *
 * @returns Its signed area, positive counter-clockwise, the middle of the area with its first
 *   corner standing for it where there is none, the way around it and a length that no two of its corners exceed.
 */
export function measureSurfaceFeature(points: ArrayLike<number>): {
  readonly area: number;
  readonly u: number;
  readonly v: number;
  readonly around: number;
  readonly across: number;
} {
  const count: number = points.length;
  const ou: number = points[0]!, ov: number = points[1]!;
  let area: number = 0, mu: number = 0, mv: number = 0, around: number = 0;
  let lowU: number = 0, highU: number = 0, lowV: number = 0, highV: number = 0;
  for (let i: number = 0; i < count; i += 2) {
    const j: number = i + 2 < count ? i + 2 : 0;
    const pu: number = points[i]! - ou, pv: number = points[i + 1]! - ov;
    const qu: number = points[j]! - ou, qv: number = points[j + 1]! - ov;
    const twice: number = pu * qv - pv * qu;
    area += twice / 2;
    mu += twice * (pu + qu) / 6;
    mv += twice * (pv + qv) / 6;
    around += hypotBinary64(qu - pu, qv - pv);
    lowU = Math.min(lowU, pu);
    highU = Math.max(highU, pu);
    lowV = Math.min(lowV, pv);
    highV = Math.max(highV, pv);
  }
  return {
    area,
    u: area > 0 ? ou + mu / area : ou,
    v: area > 0 ? ov + mv / area : ov,
    around,
    across: hypotBinary64(highU - lowU, highV - lowV),
  };
}
