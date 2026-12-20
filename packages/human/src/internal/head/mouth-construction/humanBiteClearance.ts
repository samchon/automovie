import type { AutoMovieGeometryPhysicsGjkTypes } from "@automovie/geometry";
import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieHumanToothPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_MOUTH_CLOSED } from "../mouth/HUMAN_MOUTH_CLOSED";
import { HUMAN_CROWN_SAMPLES } from "./HUMAN_CROWN_SAMPLES";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownRows } from "./humanToothCrownRows";
import { humanToothCrownSections } from "./humanToothCrownSections";

/**
 * Free space required below the nominal occlusion. Each hull uses the
 * crown's width between its contacts on the arch. The two quadrants mirror
 * each other, so the right half determines the slide for both.
 * See docs/sources/makehuman-oral-proxies.md for the convex approximation.
 *
 * @param teeth Placed crowns in the nominal bite.
 * @returns Downward translation of the entire lower arch, mm.
 */
export function humanBiteClearance(
  teeth: readonly IAutoMovieHumanToothPlacement[],
): number {
  const distance: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeGjk> =
    AutoMovieGeometryPhysics.preparePhysicalShapeGjk(0);
  const right: IAutoMovieHumanToothPlacement[] = teeth.filter(
    (tooth: IAutoMovieHumanToothPlacement): boolean => tooth.neck[2] > 0,
  );
  function row(jaw: "upper" | "lower"): IBoundedSolid[] {
    return right
      .filter(
        (tooth: IAutoMovieHumanToothPlacement): boolean => tooth.jaw === jaw,
      )
      .map(hull);
  }
  const upper: IBoundedSolid[] = row("upper");
  const lower: IBoundedSolid[] = row("lower");
  let drop: number = 0;
  for (let ai: number = 0; ai < upper.length; ++ai) {
    const a: IBoundedSolid = upper[ai]!;
    for (let bi: number = 0; bi < lower.length; ++bi) {
      const b: IBoundedSolid = lower[bi]!;
      const sep: number = a.solid.radius + b.solid.radius + 1e-12;
      if (
        a.maxX + sep < b.minX ||
        b.maxX + sep < a.minX ||
        a.maxZ + sep < b.minZ ||
        b.maxZ + sep < a.minZ ||
        b.maxY - drop + sep < a.minY
      )
        continue;
      const bPoints: readonly IAutoMovieVector3[] = b.solid.points;
      const shiftedPoints: IAutoMovieVector3[] = b.shiftedPoints;
      const shiftedSolid: AutoMovieGeometryPhysicsGjkTypes.ISolid = {
        points: shiftedPoints,
        radius: b.solid.radius,
      };
      function clear(slide: number): boolean {
        for (let k: number = 0; k < bPoints.length; ++k) {
          shiftedPoints[k]!.y = bPoints[k]!.y - slide;
        }
        return distance(a.solid, shiftedSolid).lower > 0;
      }
      if (clear(drop)) continue;
      // The Minkowski difference is convex. On the vertical ray from an
      // occupied point it ends once, no later than separated height ranges.
      let low: number = drop;
      let high: number = b.maxY - a.minY +
        2 * (a.solid.radius +
        b.solid.radius);
      while (high - low > a.solid.radius) {
        const middle: number = (low + high) / 2;
        if (clear(middle)) high = middle;
        else low = middle;
      }
      drop = high;
    }
  }
  return drop * 1000;
}

interface IBoundedSolid {
  readonly solid: AutoMovieGeometryPhysicsGjkTypes.ISolid;
  readonly shiftedPoints: IAutoMovieVector3[];
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

const CROWN_ANGLES: Float64Array = Float64Array.from(
  { length: HUMAN_CROWN_SAMPLES },
  (_: unknown, i: number): number => (2 * Math.PI * i) / HUMAN_CROWN_SAMPLES,
);

const CROWN_COS: Float64Array = Float64Array.from(
  { length: HUMAN_CROWN_SAMPLES },
  (_: unknown, i: number): number => Math.cos(CROWN_ANGLES[i]!),
);

const CROWN_SIN: Float64Array = Float64Array.from(
  { length: HUMAN_CROWN_SAMPLES },
  (_: unknown, i: number): number => Math.sin(CROWN_ANGLES[i]!),
);

const CROWN_COS_ABS: Float64Array = Float64Array.from(
  { length: HUMAN_CROWN_SAMPLES },
  (_: unknown, i: number): number => Math.abs(CROWN_COS[i]!),
);

const CROWN_SIN_ABS: Float64Array = Float64Array.from(
  { length: HUMAN_CROWN_SAMPLES },
  (_: unknown, i: number): number => Math.abs(CROWN_SIN[i]!),
);

/**
 * Exact closed-form radial distance of a rational quadratic conic quarter with
 * axis-aligned tangents, half-extents `(a, b)`, and rational weight
 * `weight = rho / (1 - rho)` along a ray with direction cosines `(c, s) >= 0`.
 *
 * Solving `s * x(t) = c * y(t)` in `u = t / (1 - t) >= 0` reduces directly to
 * `u^2 + 2 * weight * (1 - k) * u - k = 0` with `k = (s * a) / (c * b)`.
 */
function conicQuarterRadius(
  a: number,
  b: number,
  weight: number,
  c: number,
  s: number,
): number {
  if (s === 0) return a;
  if (c === 0) return b;
  const k: number = (s * a) / (c * b);
  const halfB: number = weight * (k - 1);
  const u: number = halfB + Math.sqrt(halfB * halfB + k);
  const denom: number = 1 + 2 * weight * u + u * u;
  const x: number = (a * (1 + 2 * weight * u)) / denom;
  const y: number = (b * (2 * weight * u + u * u)) / denom;
  return Math.hypot(x, y);
}

/** Sample the conic crowns at the same angular resolution as their lofts. */
function hull(tooth: IAutoMovieHumanToothPlacement): IBoundedSolid {
  const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
  const w: number = crown.shoulder;
  const weight: number = w / (1 - w);
  const points: IAutoMovieVector3[] = [];
  const shiftedPoints: IAutoMovieVector3[] = [];
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  const nx: number = tooth.neck[0];
  const ny: number = tooth.neck[1];
  const nz: number = tooth.neck[2];
  const ax: number = crown.axis[0];
  const ay: number = crown.axis[1];
  const az: number = crown.axis[2];
  const ux: number = crown.u[0];
  const uy: number = crown.u[1];
  const uz: number = crown.u[2];
  const vx: number = crown.v[0];
  const vy: number = crown.v[1];
  const vz: number = crown.v[2];
  function append(height: number, u: number, v: number): void {
    const x: number = (nx + height * ax + u * ux + v * vx) / 1000;
    const y: number = (ny + height * ay + u * uy + v * vy) / 1000;
    const z: number = (nz + height * az + u * uz + v * vz) / 1000;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    points.push({ x, y, z });
    shiftedPoints.push({ x, y, z });
  }
  append(tooth.crown.height, 0, 0);
  const rows: [number, number, number, number][] = humanToothCrownRows(
    crown,
    tooth.crown.height,
  );
  for (let ri: number = 0; ri < rows.length; ++ri) {
    const [height, half, labial, lingual]: [number, number, number, number] =
      rows[ri]!;
    for (let i: number = 0; i < HUMAN_CROWN_SAMPLES; ++i) {
      const cosI: number = CROWN_COS[i]!;
      const sinI: number = CROWN_SIN[i]!;
      const radius: number = conicQuarterRadius(
        half,
        sinI >= 0 ? labial : lingual,
        weight,
        CROWN_COS_ABS[i]!,
        CROWN_SIN_ABS[i]!,
      );
      append(height, radius * cosI, radius * sinI);
    }
  }
  return {
    solid: { points, radius: HUMAN_MOUTH_CLOSED / 1000 },
    shiftedPoints,
    minX,
    maxX,
    minY,
    maxY,
    minZ,
    maxZ,
  };
}
