import type {
  IAutoMovieModelProducts,
  IAutoMovieRigJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryRigidTransform } from "../../math/algebra/AutoMovieGeometryRigidTransform";
import type { IModelTree } from "./IModelTree";
import { resolveJointMotion } from "./resolveJointMotion";

/**
 * Make a link for the root of a model and for each of its joints.
 *
 * A link and the joint that moves it have one id, and the frame of the link at rest
 * is that of the joint. A node that no joint moves is no link: it rides the link
 * before it.
 *
 * A joint from outside keeps the motion that it is stated with.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): a body hangs in the frame of the
 *   body that encloses it.
 * @param coupled Joints that a coupling names. They keep their coordinate where they are
 *   held at 0. Nobody who reads the frames alone needs them.
 */
export function modelTree(
  source: Pick<IAutoMovieModelProducts, "joints" | "entity">,
  coupled: ReadonlySet<string> = new Set(),
): IModelTree {
  const base = source.entity?.root;
  const root: string = base?.id ?? "root";
  const frames: Map<string, IAutoMovieRigidTransform> = new Map([
    [
      root,
      base?.frame ?? {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieGeometryQuaternion.identity(),
      },
    ],
  ]);
  const joints: IAutoMovieRigJoint[] = [];
  for (const joint of source.joints) {
    const parent: string = joint.parent ?? root;
    const stated = joint.rest;
    const rest: IAutoMovieRigidTransform = {
      position: stated.translation,
      rotation: stated.rotation,
    };
    // The rest of a joint without a carrier is stated in the model.
    const frame: IAutoMovieRigidTransform = joint.parent === null
      ? AutoMovieGeometryRigidTransform.prepareRelative(frames.get(root)!)(rest)
      : rest;
    hang(joint, parent, frame);
  }
  return { root, frames, joints };

  function hang(
    { id, axes, motion }: IAutoMovieModelProducts.IJoint,
    parent: string,
    frame: IAutoMovieRigidTransform,
  ): void {
    joints.push({
      id,
      parent,
      child: id,
      frame,
      motion: motion ?? resolveJointMotion(axes, coupled.has(id)),
    });
    frames.set(
      id,
      AutoMovieGeometryRigidTransform.prepareCompose(frames.get(parent)!)(frame),
    );
  }
}
