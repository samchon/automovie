import type {
  IAutoMovieHit,
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAirProjectile } from "../physical-air/prepareAirProjectile";
import type { IFirstProjectileContactPlaneCollider } from "./IFirstProjectileContactPlaneCollider";
import { prepareFirstProjectileContactAdjacent } from "./prepareFirstProjectileContactAdjacent";
import { preparePlaneCrossing } from "./preparePlaneCrossing";

/**
 * Prepare a drag-free sphere's first contact with fixed planes, in closed form. Its
 * centre is `origin + v t + g t^2 / 2`, so its height over a plane less its
 * radius is `a t^2 + b t + c` with `a = (g . n) / 2`, `b = v . n` and `c =
 * (origin - point) . n - radius`: the contact is the least second in the span
 * where that falls to zero, or the span's start where it is already at or
 * below zero (an initial touch is reported, as the sweep reports it). Of two
 * planes met at one second, the first listed is kept, the sweep's tie rule.
 * The point and normal are the plane's nearest-point reading there.
 */
export function preparePlaneFirstContact(
  projectile: IAutoMovieProjectile,
  planes: readonly IFirstProjectileContactPlaneCollider[],
  radius: number,
): (span: IAutoMovieProjectileFirstContact.ISpan) => IAutoMovieHit | null {
  const doubleAbove: (x: number) => number = prepareFirstProjectileContactAdjacent(
    1,
  );
  const doubleBelow: (x: number) => number = prepareFirstProjectileContactAdjacent(
    -1,
  );
  const crossings: ((start: number, end: number) => number)[] = planes.map(
    (
      { plane }: IFirstProjectileContactPlaneCollider,
    ): ((
      start: number,
      end: number,
    ) => number) =>
      preparePlaneCrossing(projectile, plane, radius, doubleAbove, doubleBelow),
  );
  const at: (t: number) => IAutoMovieProjectileState =
    prepareAirProjectile(projectile);
  return (
    span: IAutoMovieProjectileFirstContact.ISpan,
  ): IAutoMovieHit | null => {
    let time: number = Infinity;
    let which: number = -1;
    for (let k: number = 0; k < crossings.length; ++k) {
      const crossed: number = crossings[k]!(span.start, span.end);
      if (crossed < time) {
        time = crossed;
        which = k;
      }
    }
    if (which < 0) return null;
    const collider: IAutoMovieProjectileFirstContact.ICollider =
      planes[which]!.collider;
    const centre: IAutoMovieVector3 = at(time).position;
    const near: IAutoMovieProjectileFirstContact.INearest = collider.nearest(
      centre,
      centre,
      time,
    );
    return {
      time,
      point: near.point,
      normal: near.normal,
      collider: collider.id,
    };
  };
}
