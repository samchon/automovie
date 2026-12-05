import { blossCurvatureShare } from "./blossCurvatureShare";
import type { IMotionTrajectoryPathBloss } from "./IMotionTrajectoryPathBloss";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";
import type { IMotionTrajectoryPathPiece } from "./IMotionTrajectoryPathPiece";

/**
 * The place and travel angle at `ground` along a clothoid or Bloss row, from
 * a piece's start: `(x, z) += ∫ (sin θ, cos θ) du` by ten-point
 * Gauss-Legendre quadrature (Abramowitz and Stegun, Handbook of Mathematical
 * Functions, 1964, 25.4.30 and table 25.4). On a piece of at most half a
 * radian of heading change the integrand is entire, so the rule's error, of
 * order `0.5^20 / 20!`, is below a double's precision: the result is the
 * Fresnel integral of the clothoid (DLMF 7.2) to rounding.
 */
export function prepareIntegrateMotionTrajectoryCurve(
  shape: IMotionTrajectoryPathCurve,
  h: number,
): (
  piece: IMotionTrajectoryPathPiece,
) => (ground: number) => IMotionTrajectoryPathPiece {
  const angleAt: (ground: number) => number = prepareAngle(shape, h);
  return (
    piece: IMotionTrajectoryPathPiece,
  ): ((ground: number) => IMotionTrajectoryPathPiece) =>
    (ground: number): IMotionTrajectoryPathPiece => {
      const half: number = (ground - piece.ground) / 2;
      const middle: number = (ground + piece.ground) / 2;
      let x: number = 0;
      let z: number = 0;
      for (const [node, weight] of GAUSS_LEGENDRE_10) {
        const angle: number = angleAt(middle + half * node);
        x += weight * Math.sin(angle);
        z += weight * Math.cos(angle);
      }
      return {
        ground,
        x: piece.x + x * half,
        z: piece.z + z * half,
        angle: angleAt(ground),
      };
    };
}

/**
 * The travel angle at a ground distance into a clothoid or Bloss row,
 * radians, from its start angle `h`: `h + κ0 u + c u² / 2` on a clothoid,
 * and on Bloss `h + κ0 u + Δκ (L (B(t1) − B(t0)) − b(t0) u)` with
 * `b = 3t² − 2t³`, `B = t³ − t⁴ / 2` its integral, `t0` the row's offset
 * share and `t1` the share at `u`.
 */
function prepareAngle(
  { start, rate, bloss }: IMotionTrajectoryPathCurve,
  h: number,
): (ground: number) => number {
  // The clothoid keeps its original sum order, so a trajectory without Bloss
  // easements places its rows to the same bits as before they existed.
  if (bloss === undefined)
    return (ground: number): number =>
      h + start * ground + (rate * ground * ground) / 2;
  const { offset, full, change }: IMotionTrajectoryPathBloss = bloss;
  const from: number = offset / full;
  const before: number = integral(from);
  const curvature: number = blossCurvatureShare(from);
  return (ground: number): number =>
    h +
    (start * ground +
      change *
        (full * (integral((offset + ground) / full) - before) -
          curvature * ground));
}

/**
 * The integral of the Bloss share from 0, `t³ − t⁴ / 2`.
 */
function integral(ratio: number): number {
  return ratio * ratio * ratio * (1 - ratio / 2);
}

/**
 * Ten-point Gauss-Legendre nodes on [-1, 1] and weights (Abramowitz and
 * Stegun, table 25.4), exact for polynomials to degree nineteen.
 */
const GAUSS_LEGENDRE_10: readonly (readonly [number, number])[] = [
  [-0.9739065285171717, 0.06667134430868814],
  [-0.8650633666889845, 0.1494513491505806],
  [-0.6794095682990244, 0.21908636251598204],
  [-0.4333953941292472, 0.26926671930999635],
  [-0.14887433898163122, 0.29552422471475287],
  [0.14887433898163122, 0.29552422471475287],
  [0.4333953941292472, 0.26926671930999635],
  [0.6794095682990244, 0.21908636251598204],
  [0.8650633666889845, 0.1494513491505806],
  [0.9739065285171717, 0.06667134430868814],
];
