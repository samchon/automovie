import type { IAutoMovieProjectile, IAutoMovieProjectileFirstContact, IAutoMovieVector3 } from "@automovie/interface";
import { dot } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";
import { prepareFirstNonPositive } from "./prepareFirstNonPositive";

export function preparePlaneCrossing(
  projectile: IAutoMovieProjectile,
  plane: IAutoMovieProjectileFirstContact.IPlane,
  radius: number,
  doubleAbove: (x: number) => number,
  doubleBelow: (x: number) => number,
  tail?: IAutoMovieVector3,
): (start: number, end: number) => number {
  const n: IAutoMovieVector3 = plane.normal;
  const extent: number = tail === undefined
    ? radius
    : radius - Math.min(0, dot(tail, n));
  return prepareFirstNonPositive(
    0.5 * dot(projectile.gravity, n),
    dot(projectile.velocity, n),
    dot(
      subtract(projectile.origin, plane.point),
      n,
    ) - extent,
    doubleAbove,
    doubleBelow,
  );
}
