import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMovieRigJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import { jointMotion } from "./jointMotion";
import { rigidFrame } from "./rigidFrame";

/**
 * Make a link for the root of a model and for each of its joints.
 *
 * A link and the joint that moves it have one id, and the frame of the link at rest
 * is that of the joint. A node that no joint moves is no link: it rides the link
 * before it.
 *
 * What keeps its attitude while an arm carries it round is stated by the model: a joint
 * between both that follows the arm at the ratio -1.
 *
 * @reference MuJoCo da8449a12f, src/engine/engine_core_smooth.c, mj_kinematics1: a
 *   body hangs in the frame of the body that encloses it.
 * @param coupled Joints that a coupling names. They keep their coordinate where they are
 *   held at 0. Nobody who reads the frames alone needs them.
 */
export function modelTree(
  source: Pick<IModelSource, "joints" | "entity">,
  coupled: ReadonlySet<string> = new Set(),
): IModelTree {
  const ids: ReadonlySet<string> = new Set(
    source.joints.map((joint) => joint.id),
  );
  const base = source.entity?.rig.bones.find(
    (bone) => bone.parent === null && !ids.has(bone.bone),
  );
  const root: string = base?.bone ?? "root";
  const frames: Map<string, IAutoMovieRigidTransform> = new Map([
    [
      root,
      base === undefined
        ? {
            position: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieGeometryQuaternion.identity(),
          }
        : rigidFrame(base.rest),
    ],
  ]);
  const joints: IAutoMovieRigJoint[] = [];
  for (const joint of source.joints) {
    const parent: string = joint.parent ?? root;
    const rest: IAutoMovieRigidTransform = rigidFrame(joint.rest);
    // The rest of a joint without a carrier is stated in the model.
    const frame: IAutoMovieRigidTransform = joint.parent === null
      ? AutoMovieGeometryRigidTransform.prepareRelative(frames.get(root)!)(rest)
      : rest;
    hang(joint.id, parent, frame, joint.axes);
  }
  return { root, frames, joints };

  function hang(
    id: string,
    parent: string,
    frame: IAutoMovieRigidTransform,
    axes: readonly IAutoMovieModelProducts.IAxis[],
  ): void {
    joints.push({
      id,
      parent,
      child: id,
      frame,
      motion: jointMotion(axes, coupled.has(id)),
    });
    frames.set(
      id,
      AutoMovieGeometryRigidTransform.prepareCompose(frames.get(parent)!)(frame),
    );
  }
}
