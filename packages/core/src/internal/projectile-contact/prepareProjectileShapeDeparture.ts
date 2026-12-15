import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileFirstContactContinuousPose,
  IAutoMovieProjectileState,
  IAutoMovieResolveContactEvents,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";
import { prepareAirProjectile } from "../physical-air/prepareAirProjectile";
import type { IRelativeMotionResult } from "./IRelativeMotionResult";
import { lowerProjectileShapeDeparture } from "./lowerProjectileShapeDeparture";
import { oneProjectileShapeDepartureNorm } from "./oneProjectileShapeDepartureNorm";
import { prepareRelativeMotion } from "./prepareRelativeMotion";
import { shapeProjectileShapeDepartureReach } from "./shapeProjectileShapeDepartureReach";
import { upperProjectileShapeDeparture } from "./upperProjectileShapeDeparture";

/**
 * Prepare a certified separating prefix for one resolved sphere and finite convex shape.
 *
 * Let `u` be the initial centre minus a point carried by the collider, and `v`
 * the initial projectile velocity minus the caller's reference velocity. Every
 * fixed unit axis `m` that can separate the ball by time `h` must satisfy `m ·
 * u > radius - M h`, where `M` bounds the speed of that relative point. Scale
 * `u` by an upper bound `s` on its norm. The possible axes then lie in a cone
 * about `u / s`. Cauchy-Schwarz bounds their loss of projected opening by the
 * cone's chord radius times `|v|`. Subtract the translation's velocity
 * uncertainty and maximum rotational point speed to bound how fast support
 * advances. With strictly positive remaining opening, every axis that clears
 * within the prefix stays clear through it, even from a shallow overlap.
 *
 * The rotational speed bound is angular speed times reach about the parent
 * pivot, including the shape's local offset. This is the directional motion
 * bound used by conservative advancement (Catto, Continuous Collision, GDC
 * 2013, slides 20–23). Completeness after the positive witness is the ordinary
 * contact scan's guarantee.
 */
export function prepareProjectileShapeDeparture(
  id: string,
  shape: IAutoMoviePhysicalShape,
  read: (t: number) => IAutoMovieRigidTransform,
  motion: IAutoMovieProjectileFirstContactContinuousPose,
  nearestOf: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapeNearest>,
  projectile: IAutoMovieProjectile,
  options: IAutoMovieProjectileFirstContact.IOptions,
): (
  contact: IAutoMovieResolveContactEvents.IInitialContact,
) => IAutoMovieResolveContactEvents.IDeparture | undefined {
  if (
    options.departing !== id ||
    options.radius <= 0 ||
    options.tail !== undefined ||
    projectile.drag !== undefined
  )
    return (): undefined => undefined;
  const reach: number = shapeProjectileShapeDepartureReach(shape);
  const acceleration: number = oneProjectileShapeDepartureNorm(
    projectile.gravity,
  );
  const at = prepareAirProjectile(projectile);
  const relativeMotion: (
    start: number,
    anchor: IAutoMovieVector3,
    reference: IAutoMovieVector3,
  ) => IRelativeMotionResult = prepareRelativeMotion(projectile);
  return (
    contact: IAutoMovieResolveContactEvents.IInitialContact,
  ): IAutoMovieResolveContactEvents.IDeparture | undefined => {
    if (contact.gap === Infinity) return undefined;
    const bound: IAutoMovieProjectileFirstContact.IMotionBound | undefined =
      motion.bound(contact.start, contact.end);
    if (bound === undefined) return undefined;
    if (
      bound.end <= contact.start ||
      bound.end > contact.end ||
      bound.velocityError < 0 ||
      bound.angularSpeed < 0
    )
      throw new RangeError(
        "Projectile shape departure needs a motion bound within its search.",
      );

    const centre: IAutoMovieProjectileState = at(contact.start);
    const nearest: IAutoMoviePhysicalShapeNearest.IResult =
      nearestOf(read(contact.start), centre.position, centre.position);
    if (nearest.distance <= 0) return undefined;

    const rotation: number =
      bound.angularSpeed === 0
        ? 0
        : upperProjectileShapeDeparture(bound.angularSpeed * reach);
    const uncertainty: number = upperProjectileShapeDeparture(
      bound.velocityError + rotation,
    );
    const initial: IRelativeMotionResult = relativeMotion(
      contact.start,
      nearest.point,
      bound.referenceVelocity,
    );
    const opening: number = lowerProjectileShapeDeparture(
      lowerProjectileShapeDeparture(initial.projection / initial.offsetNorm) - uncertainty,
    );
    if (opening === Infinity || opening <= 0 || initial.speed === Infinity)
      return undefined;

    // Allocate half the available speed to direction variation and one quarter
    // to acceleration. The remaining quarter makes all these projections grow.
    const cone: number = lowerProjectileShapeDeparture(
      lowerProjectileShapeDeparture(opening / initial.speed) / 2,
    );
    const accelerationBudget: number = lowerProjectileShapeDeparture(
      opening / 4,
    );
    const movement: number = upperProjectileShapeDeparture(
      upperProjectileShapeDeparture(initial.speed + uncertainty) + accelerationBudget,
    );
    const room: number = lowerProjectileShapeDeparture(
      lowerProjectileShapeDeparture(options.radius - initial.offsetNorm) +
        lowerProjectileShapeDeparture(lowerProjectileShapeDeparture(lowerProjectileShapeDeparture(initial.offsetNorm * cone) * cone) / 2),
    );
    if (movement === Infinity || room <= 0 || cone <= 0) return undefined;

    const duration: number =
      Math.min(
        room / movement,
        acceleration > 0 ? accelerationBudget / acceleration : Infinity,
      ) / 2;
    const t: number = Math.min(bound.end, contact.start + duration);
    const travelled: number = upperProjectileShapeDeparture(t - contact.start);
    if (
      t <= contact.start ||
      upperProjectileShapeDeparture(travelled * movement) > room ||
      upperProjectileShapeDeparture(travelled * acceleration) > accelerationBudget
    )
      return undefined;

    const gap: number = contact.at(t);
    return gap !== Infinity && gap > 0
      ? { kind: "clearance", time: t }
      : undefined;
  };
}
