import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMovieRigCoupling,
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
 * A plate that is pressed while an arm carries it round keeps its attitude. A link
 * without matter stands between both for it, and its turn cancels that of the arm.
 *
 * @reference MuJoCo da8449a12f, src/engine/engine_core_smooth.c, mj_kinematics1: a
 *   body hangs in the frame of the body that encloses it. A joint equality with
 *   the coefficient -1 cancels a turn.
 * @param coupled Joints that a coupling names. They keep their coordinate where they are
 *   held at 0. Nobody who reads the frames alone needs them.
 */
export function modelTree(source: Pick<IModelSource, "joints" | "entity">, coupled: ReadonlySet<string> = new Set()): IModelTree {
  const ids: ReadonlySet<string> = new Set(source.joints.map((joint) => joint.id));
  const base = source.entity?.rig.bones.find((bone) => bone.parent === null && !ids.has(bone.bone));
  const root: string = base?.bone ?? "root";
  const frames: Map<string, IAutoMovieRigidTransform> = new Map([[
    root,
    base === undefined
      ? { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() }
      : rigidFrame(base.rest),
  ]]);
  const known: Map<string, IAutoMovieModelProducts.IJoint> = new Map();
  const joints: IAutoMovieRigJoint[] = [];
  const couplings: IAutoMovieRigCoupling[] = [];
  for (const joint of source.joints) {
    known.set(joint.id, joint);
    const parent: string = joint.parent ?? root;
    const rest: IAutoMovieRigidTransform = rigidFrame(joint.rest);
    // The rest of a joint without a carrier is stated in the model.
    const frame: IAutoMovieRigidTransform = joint.parent === null
      ? AutoMovieGeometryRigidTransform.prepareRelative(frames.get(root)!)(rest)
      : rest;
    const carrier: IAutoMovieModelProducts.IJoint | undefined = joint.parent === null
      ? undefined
      : known.get(joint.parent);
    if (joint.kind === "pedal" && carrier?.kind === "crank") {
      const level: string = `${joint.id}#level`;
      const turn: IAutoMovieModelProducts.IAxis = carrier.axes[0]!;
      hang(level, parent, { position: frame.position, rotation: AutoMovieGeometryQuaternion.identity() }, [
        { ...turn, range: null },
      ]);
      hang(joint.id, level, { position: { x: 0, y: 0, z: 0 }, rotation: frame.rotation }, joint.axes);
      couplings.push({
        type: "sum",
        id: `${level}#follows`,
        terms: [
          { coordinate: { of: level }, factor: 1 },
          { coordinate: { of: carrier.id }, factor: 1 },
        ],
        range: { least: 0, most: 0 },
      });
    } else hang(joint.id, parent, frame, joint.axes);
  }
  return { root, frames, joints, couplings };

  function hang(
    id: string,
    parent: string,
    frame: IAutoMovieRigidTransform,
    axes: readonly IAutoMovieModelProducts.IAxis[],
  ): void {
    joints.push({ id, parent, child: id, frame, motion: jointMotion(axes, coupled.has(id)) });
    frames.set(id, AutoMovieGeometryRigidTransform.prepareCompose(frames.get(parent)!)(frame));
  }
}
