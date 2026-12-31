import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieResolvedFrame, IAutoMovieResolvedStaging, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The place in the world of a frame that is rigid in a link, from a product of transforms
 * up its tree, so that a test of what a place depends on needs no other service.
 *
 * Every joint on the way has axes and no ball.
 *
 * @param roots The place of the root of each body.
 * @param values The coordinates of each body, in radians and metres.
 */
export function placeFrame(
  staging: IAutoMovieResolvedStaging,
  roots: readonly IAutoMovieRigidTransform[],
  values: readonly Float64Array[],
  frame: IAutoMovieResolvedFrame,
): IAutoMovieRigidTransform {
  if (frame.type !== "fixed") throw new Error("Only a frame that is rigid in a link has a place here.");
  const { body, transform }: { readonly body: number; readonly transform: IAutoMovieRigidTransform } = frame;
  let at: IAutoMovieRigidTransform = transform;
  if (body < 0) return at;
  const { links, rig: { joints = [] } } = staging.bodies[body]!.rig;
  for (let { link }: { link: number } = frame; links[link]!.parent >= 0; link = links[link]!.parent) {
    const { first, joint } = links[link]!;
    const { frame: held, motion } = joints[joint]!;
    if (motion.type !== "axes") throw new Error("Only a joint with axes has a place here.");
    const moved: IAutoMovieRigidTransform = motion.axes.reduce((before: IAutoMovieRigidTransform, axis, index: number): IAutoMovieRigidTransform => {
      const way: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(axis.direction, values[body]![first + index]!);
      return AutoMovieGeometryRigidTransform.prepareCompose(before)(axis.motion === "turn"
        ? { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.fromAxisAngleVector(way) }
        : { position: way, rotation: { x: 0, y: 0, z: 0, w: 1 } });
    }, held);
    at = AutoMovieGeometryRigidTransform.prepareCompose(moved)(at);
  }
  return AutoMovieGeometryRigidTransform.prepareCompose(roots[body]!)(at);
}
