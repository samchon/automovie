import type {
  IAutoMoviePhysicalShape,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileFirstContactShapePose,
  IAutoMovieProjectileFirstContactCertifiedShapePose,
  IAutoMovieRigidTransform,
  IAutoMovieProjectileState,
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieProjectileFirstContactContinuousPose,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineAir } from "../../physics/AutoMovieEngineAir";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { physicalShapeQueryImplementation } from "../../physics/internal/physicalShapeQueryImplementation";
import { admitProjectileShapePose } from "./admitProjectileShapePose";
import type { IFixedRoundCollider } from "./IFixedRoundCollider";
import type { IPreparedProjectileCollider } from "./IPreparedProjectileCollider";
import { prepareProjectilePlaneDeparture } from "./prepareProjectilePlaneDeparture";
import { prepareProjectileShapeDeparture } from "./prepareProjectileShapeDeparture";
import { projectileFixedRound } from "./projectileFixedRound";
import { readProjectileColliderDeparture } from "./readProjectileColliderDeparture";

/**
 * An admitted convex collider placed by a fixed frame or by a reading on the
 * supplied flight clock. A fixed frame certifies an explicitly resolved
 * departure by the shape's supporting plane at the contact
 * (`projectilePlaneDeparture` with that plane's normal): the shape lies
 * behind the plane, so a projectile that leaves the plane cannot enter it
 * before the plane's witness. A continuous pose can certify one for a
 * positive-radius sphere on a drag-free flight. The proof only reaches an
 * observed positive clearance for this pair. An opaque reader, or missing
 * continuous bounds, preserves initial contact.
 *
 * @param id The collider's id.
 * @param shape The shape, in its parent's frame.
 * @param pose A fixed parent pose, an opaque pose reader or a continuously
 *   bounded pose path in launch seconds.
 * @returns The collider.
 */
export function createProjectileShapeCollider(
  id: string,
  shape: IAutoMoviePhysicalShape,
  pose: IAutoMovieProjectileFirstContact.IShapePoseInput,
): IAutoMovieProjectileFirstContact.ICollider {
  /*
   * An admitted convex collider placed by a fixed frame or by a reading on the
   * supplied flight clock. A fixed frame certifies an explicitly resolved
   * departure by the shape's supporting plane at the contact
   * (`projectilePlaneDeparture` with that plane's normal): the shape lies
   * behind the plane, so a projectile that leaves the plane cannot enter it
   * before the plane's witness. A continuous pose can certify one for a
   * positive-radius sphere on a drag-free flight. The proof only reaches an
   * observed positive clearance for this pair. An opaque reader, or missing
   * continuous bounds, preserves initial contact.
   * Parameter id: The collider's id.
   * Parameter shape: The shape, in its parent's frame.
   * Parameter pose: A fixed parent pose, an opaque pose reader or a continuously
   * bounded pose path in launch seconds.
   * Returns: The collider.
   */
  const source: IAutoMovieProjectileFirstContactShapePose = shapePose(pose);
  const motion:
    | IAutoMovieProjectileFirstContactCertifiedShapePose
    | undefined = source.type === "certified" ? source : undefined;
  const read: (t: number) => IAutoMovieRigidTransform =
    source.type === "static"
      ? (): IAutoMovieRigidTransform => source.pose
      : source.type === "sampled"
        ? (t: number): IAutoMovieRigidTransform => source.at(t)
        : (t: number): IAutoMovieRigidTransform =>
            admitProjectileShapePose(source.at(t));
  const geometry: IAutoMoviePhysicalShape =
    motion === undefined
      ? shape
      : {
          ...shape,
          transform: admitProjectileShapePose(
            shape.transform,
          ),
        };
  const still: IAutoMovieRigidTransform | undefined =
    source.type === "static" ? source.pose : undefined;
  const queryAt = physicalShapeQueryImplementation.preparePlacedQuery(
    geometry,
  );
  const fixed = still === undefined ? undefined : queryAt(still);
  const nearest: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest> =
    (pose, a, b) => (fixed ?? queryAt(pose)).nearest(a, b);
  const collider: IPreparedProjectileCollider = {
    id,
    ...(motion !== undefined
      ? {
          departure: readProjectileColliderDeparture((projectile, options) =>
            prepareProjectileShapeDeparture(
              id,
              geometry,
              read,
              motion,
              nearest,
              projectile,
              options,
            ),
          ),
        }
      : still !== undefined
        ? {
            // A shape in a fixed frame does not move.
            speed: (): number => 0,
            // A fixed convex shape lies behind its supporting plane at the
            // contact, so a projectile leaving that plane leaves the shape:
            // the plane's own departure proof holds for it.
            departure: readProjectileColliderDeparture((projectile, options) => {
              if (options.departing !== id) return (): undefined => undefined;
              const at: (t: number) => IAutoMovieProjectileState =
                AutoMovieEngineAir.prepareProjectile(projectile);
              return (
                contact: IAutoMovieResolveContactEvents.IInitialContact,
              ): IAutoMovieResolveContactEvents.IDeparture | undefined => {
                const state: IAutoMovieProjectileState = at(contact.start);
                const end: IAutoMovieVector3 =
                  options.tail === undefined || state.rotation === undefined
                    ? state.position
                    : AutoMovieEngineVector3.add(
                        state.position,
                        AutoMovieEngineQuaternion.rotateVector(
                          state.rotation,
                          options.tail,
                        ),
                      );
                return prepareProjectilePlaneDeparture(
                  id,
                  nearest(still, state.position, end).normal,
                  projectile,
                  options,
                )(contact);
              };
            }),
          }
        : {}),
    distance:
      fixed === undefined
        ? (a, b, t): number => queryAt(read(t)).distance(a, b)
        : (a, b): number => fixed.distance(a, b),
    nearest: (
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      t: number,
    ): IAutoMovieProjectileFirstContact.INearest => {
      const near: IAutoMoviePhysicalShapeNearest.IResult =
        nearest(read(t), a, b);
      return {
        distance: near.distance,
        point: near.point,
        normal: near.normal,
      };
    },
  };
  if (
    fixed?.roundEnds !== undefined &&
    (geometry.kind === "sphere" || geometry.kind === "capsule")
  ) {
    const [a, b] = fixed.roundEnds;
    const fixedRound: IFixedRoundCollider = {
      geometry: { a, b, radius: geometry.radius },
      distance: collider.distance,
      nearest: collider.nearest,
    };
    Object.defineProperty(collider, projectileFixedRound, {
      value: fixedRound,
    });
  }
  return collider;
}

/*
 * Admit the earlier untagged spellings once at the boundary; the tagged modes
 * pass through. An untagged reader function is the opaque sampled mode, as on
 * master. An untagged continuous pose is recognized by its `at` reader rather
 * than by a `bound` member, so a fixed pose that carries an unrelated
 * `bound: undefined` stays static.
 */
function shapePose(
  input: IAutoMovieProjectileFirstContact.IShapePoseInput,
): IAutoMovieProjectileFirstContactShapePose {
  if ("type" in input) return input;
  if (typeof input === "function") return { type: "sampled", at: input };
  if ("at" in input) {
    const source: IAutoMovieProjectileFirstContactContinuousPose = input;
    return {
      type: "certified",
      at: (t: number): IAutoMovieRigidTransform => source.at(t),
      bound: (
        start: number,
        end: number,
      ): IAutoMovieProjectileFirstContact.IMotionBound | undefined =>
        source.bound(start, end),
    };
  }
  return { type: "static", pose: input };
}
