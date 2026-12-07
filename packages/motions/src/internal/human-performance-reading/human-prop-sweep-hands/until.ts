import type {
  IAutoMovieProjectileFirstContact,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A collider present only before a flight second: from it on, the handback's
 * fitted approach owns the meeting, so the collider is absent.
 */
export function until(
  collider: IAutoMovieProjectileFirstContact.ICollider,
  end: number,
): IAutoMovieProjectileFirstContact.ICollider {
  return {
    id: collider.id,
    ...(collider.departure === undefined
      ? {}
      : { departure: collider.departure }),
    distance: (a, b, t): number =>
      t >= end
        ? Infinity
        : collider.distance === undefined
          ? collider.nearest(a, b, t).distance
          : collider.distance(a, b, t),
    nearest: (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      t: number,
    ): IAutoMovieProjectileFirstContact.INearest =>
      t >= end
        ? { distance: Infinity, point: a, normal: { x: 0, y: 1, z: 0 } }
        : collider.nearest(a, b, t),
  };
}
