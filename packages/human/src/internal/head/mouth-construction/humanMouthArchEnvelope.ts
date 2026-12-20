import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieHumanToothPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";

/**
 * The dental arch's plan grown by a clearance: the half width, at a forward
 * place, of the convex hull of every crown's held sections in the horizontal
 * plane, each point grown by the clearance.
 *
 * Each section contributes its four extremes and its four shoulder points,
 * `(1 + shoulder) / 2` of the way to the corners of its extremes, which lie on
 * its conic quarters. Growing every point by a disc before the hull grows the
 * hull itself by the clearance (a Minkowski sum); each disc is a circumscribed
 * polygon, so the grown hull never falls short of the clearance.
 *
 * @param teeth The teeth.
 * @param clearance The growth, mm, nonnegative.
 * @returns The grown hull's half width at a forward place `x`, mm; zero where
 *   `x` misses it.
 */
export function humanMouthArchEnvelope(
  teeth: readonly IAutoMovieHumanToothPlacement[],
  clearance: number,
): (x: number) => number {
  const radius: number = clearance / Math.cos(Math.PI / RIM);
  const basePoints: IAutoMovieVector3[] = [];
  for (let ti: number = 0; ti < teeth.length; ++ti) {
    const tooth: IAutoMovieHumanToothPlacement = teeth[ti]!;
    const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
    const r: number = (1 + crown.shoulder) / 2;
    const nx: number = tooth.neck[0];
    const nz: number = tooth.neck[2];
    const ax: number = crown.axis[0];
    const az: number = crown.axis[2];
    const ux: number = crown.u[0];
    const uz: number = crown.u[2];
    const vx: number = crown.v[0];
    const vz: number = crown.v[2];
    for (let hi: number = 0; hi < crown.held.length; ++hi) {
      const row: readonly [number, number, number, number] = crown.held[hi]!;
      const above: number = row[0];
      const half: number = row[1];
      const labial: number = row[2];
      const lingual: number = row[3];
      const cx: number = nx + ax * above;
      const cz: number = nz + az * above;
      const hux: number = half * ux;
      const huz: number = half * uz;
      const lvx: number = labial * vx;
      const lvz: number = labial * vz;
      const gvx: number = lingual * vx;
      const gvz: number = lingual * vz;
      basePoints.push(
        { x: cx + hux, y: 0, z: cz + huz },
        { x: cx - hux, y: 0, z: cz - huz },
        { x: cx + lvx, y: 0, z: cz + lvz },
        { x: cx - gvx, y: 0, z: cz - gvz },
        { x: cx + r * (hux + lvx), y: 0, z: cz + r * (huz + lvz) },
        { x: cx + r * (-hux + lvx), y: 0, z: cz + r * (-huz + lvz) },
        { x: cx + r * (hux - gvx), y: 0, z: cz + r * (huz - gvz) },
        { x: cx + r * (-hux - gvx), y: 0, z: cz + r * (-huz - gvz) },
      );
    }
  }
  // Exact Minkowski sum identity: conv(A + B) = conv(conv(A) + B).
  // Reducing the crown point cloud to its 2D convex hull before expanding by
  // the 32-gon clearance disc yields the identical grown hull with ~97% fewer
  // points fed to the hull builder.
  const convexHull2D: (points: IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieGeometryMath.prepareConvexHull2D();
  const baseHull: IAutoMovieVector3[] = convexHull2D(basePoints);
  let hull: IAutoMovieVector3[];
  if (radius === 0) {
    hull = baseHull;
  } else {
    const expanded: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
      baseHull.length * RIM,
    );
    let write: number = 0;
    for (let bi: number = 0; bi < baseHull.length; ++bi) {
      const p: IAutoMovieVector3 = baseHull[bi]!;
      const px: number = p.x;
      const pz: number = p.z;
      for (let k: number = 0; k < RIM; ++k) {
        expanded[write++] = {
          x: px + radius * RIM_COS[k]!,
          y: 0,
          z: pz + radius * RIM_SIN[k]!,
        };
      }
    }
    hull = convexHull2D(expanded);
  }
  return (x: number): number => {
    let reach: number = 0;
    for (let i: number = 0; i < hull.length; ++i) {
      const a: IAutoMovieVector3 = hull[i]!;
      const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
      if ((a.x - x) * (b.x - x) > 0 || a.x === b.x) continue;
      const z: number = a.z + ((b.z - a.z) * (x - a.x)) / (b.x - a.x);
      reach = Math.max(reach, Math.abs(z));
    }
    return reach;
  };
}

/** Sides of the polygon each point's disc is grown by. */
const RIM: number = 32;

const RIM_COS: Float64Array = Float64Array.from(
  { length: RIM },
  (_: unknown, k: number): number => Math.cos((2 * Math.PI * k) / RIM),
);

const RIM_SIN: Float64Array = Float64Array.from(
  { length: RIM },
  (_: unknown, k: number): number => Math.sin((2 * Math.PI * k) / RIM),
);
