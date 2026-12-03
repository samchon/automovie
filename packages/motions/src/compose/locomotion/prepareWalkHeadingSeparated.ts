import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkHeadingSeparated } from "./IWalkHeadingSeparated";

/*
 * A footprint kept on its own side of the other foot's last footprint: a walk
 * that faces away from its way (aside, a sidestep) places each foot its rest
 * separation to its side of the way, and a step longer than the two
 * separations would land the trailing foot past the leading one, a crossover
 * through the stance leg. The footprint then closes up to the other foot
 * instead, the step-close of a sidestep.
 * Parameter side: The footprint's foot.
 * Parameter lateral: The footprint's own offset across the facing, metres.
 * Returns: The footprint, moved across the facing only as far as keeps the
 * two feet their offsets apart, by its ankle, world metres; the other foot's
 * last footprint and its own offset across the facing, or undefined before it
 * has one; and the footprint's facing, degrees.
 */
export function prepareWalkHeadingSeparated(
  side: AutoMovieHumanSide,
  lateral: number,
): (
  point: IAutoMovieVector3,
  other: IWalkHeadingSeparated | undefined,
  toward: number,
) => IAutoMovieVector3 {
  const sign: number = side === "left" ? 1 : -1;
  const own: number = Math.abs(lateral);
  return (point, other, toward) => {
    if (other === undefined) return point;
    const a: number = (toward * Math.PI) / 180;
    // The facing's +X, the body's left.
    const lx: number = Math.cos(a);
    const lz: number = -Math.sin(a);
    const gap: number = own + Math.abs(other.lateral);
    const apart: number =
      sign * ((point.x - other.point.x) * lx + (point.z - other.point.z) * lz);
    if (apart >= gap) return point;
    const shift: number = sign * (gap - apart);
    return { x: point.x + shift * lx, y: point.y, z: point.z + shift * lz };
  };
}
