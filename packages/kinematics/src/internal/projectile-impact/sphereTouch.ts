import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import { motionFailure } from "../motion/motionFailure";
import type { IStrikingSurface } from "./IStrikingSurface";

/**
 * Where the working point of a landing meets a ball.
 *
 * Drake a09e1934 geometry/proximity/distance_to_point_callback.cc:19-55,
 * geometry/proximity/test/distance_to_point_callback_test.cc:533-563.
 */
export function sphereTouch(
  actor: Reader.ISubject,
  point: NonNullable<IStrikeLocator["point"]>,
  centre: Vector,
): IAutoMovieResult<IStrikingSurface, IAutoMovieCompilerFinding, null> {
  const joint: IAutoMovieResolvedBone | undefined = actor.bones?.[Index[point.bone]];
  if (!joint) return motionFailure("motion.impact", "reference", point.bone,
    "the fitted striking joint", "The selected material point has no displayed frame.", ["effector"]);
  // Include the terminal offset after all writers have posed the chain.
  const world: Frame = Rigid.prepareCompose(actor.root)(Rigid.bone(joint));
  const surface: Vector = Rigid.preparePoint(world)(point.frame.position);
  const way: Vector = V.subtract(centre, surface);
  const distance: number = V.length(way);
  if (distance === 0) return motionFailure("motion.impact", "range", point.bone,
    "a striking point outside the centre of the ball", "The contact has no direction.", ["contact"]);
  return { success: true, value: {
    bone: point.bone, material: point.frame.position, normal: V.scale(way, 1 / distance), distance,
  } };
}
