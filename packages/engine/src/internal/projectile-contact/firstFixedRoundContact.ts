import type { IAutoMovieProjectile, IAutoMovieProjectileFirstContact, IAutoMovieHit, IAutoMovieVector3 } from "@automovie/interface";
import type { IFixedRoundCollider } from "./IFixedRoundCollider";
import type { IPreparedProjectileCollider } from "./IPreparedProjectileCollider";
import { prepareProjectileRoundContact } from "./prepareProjectileRoundContact";
import { projectileFixedRound } from "./projectileFixedRound";
import { add } from "../vectors/vector3";
import { identity } from "../rotation/quaternion";
import { prepareAirProjectile } from "../physical-air/prepareAirProjectile";
import { rotateVector } from "../rotation/quaternion";
import type { IFirstProjectileContactPlaneCollider } from "./IFirstProjectileContactPlaneCollider";
import type { IFirstProjectileContactRoundCollider } from "./IFirstProjectileContactRoundCollider";
import { prepareFirstProjectileContactAdjacent } from "./prepareFirstProjectileContactAdjacent";
import { preparePlaneCrossing } from "./preparePlaneCrossing";

export function firstFixedRoundContact(
  projectile: IAutoMovieProjectile,
  colliders: readonly IAutoMovieProjectileFirstContact.ICollider[],
  span: IAutoMovieProjectileFirstContact.ISpan,
  options: IAutoMovieProjectileFirstContact.IOptions,
): IAutoMovieHit | null | undefined {
  let tail: IAutoMovieVector3 | undefined;
  if (options.tail !== undefined) {
    if (projectile.attitude?.kind !== "fixed") return undefined;
    tail = rotateVector(
      projectile.attitude.rotation ?? identity(),
      options.tail,
    );
  }

  const fixed: (IFirstProjectileContactPlaneCollider | IFirstProjectileContactRoundCollider)[] = [];
  for (const collider of colliders) {
    if (collider.plane !== undefined) {
      fixed.push({ collider, plane: collider.plane });
      continue;
    }
    const admission: IFixedRoundCollider | undefined =
      (collider as IPreparedProjectileCollider)[projectileFixedRound];
    if (
      admission === undefined ||
      collider.distance !== admission.distance ||
      collider.nearest !== admission.nearest
    ) return undefined;
    fixed.push({ collider, round: admission.geometry });
  }
  const round = prepareProjectileRoundContact(
    projectile,
    span,
    options.radius,
    tail,
  );
  const doubleAbove: (x: number) => number = prepareFirstProjectileContactAdjacent(1);
  const doubleBelow: (x: number) => number = prepareFirstProjectileContactAdjacent(-1);
  let time: number = Infinity;
  let which: IAutoMovieProjectileFirstContact.ICollider | undefined;
  for (const entry of fixed) {
    const candidate: number | undefined =
      "plane" in entry
        ? preparePlaneCrossing(
            projectile,
            entry.plane,
            options.radius,
            doubleAbove,
            doubleBelow,
            tail,
          )(span.start, span.end)
        : round(entry.round);
    if (candidate === undefined) return undefined;
    if (candidate < time) {
      time = candidate;
      which = entry.collider;
    }
  }
  if (which === undefined) return null;

  const centre: IAutoMovieVector3 =
    prepareAirProjectile(projectile)(time).position;
  const nearest: IAutoMovieProjectileFirstContact.INearest = which.nearest(
    centre,
    tail === undefined ? centre : add(centre, tail),
    time,
  );
  return {
    time,
    point: nearest.point,
    normal: nearest.normal,
    collider: which.id,
  };
}
