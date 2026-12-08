import { GAUSS_LEGENDRE_10 } from "./GAUSS_LEGENDRE_10";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";
import type { IMotionTrajectoryPathPiece } from "./IMotionTrajectoryPathPiece";
import { prepareMotionTrajectoryCurveAngle } from "./prepareMotionTrajectoryCurveAngle";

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
  const angleAt: (ground: number) => number = prepareMotionTrajectoryCurveAngle(
    shape,
    h,
  );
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
