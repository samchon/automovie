import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { IRig } from "../performance/retainedRigs";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";

/** A pinch keeps the same side of the handle throughout the lift.
 * A half turn about local X exchanges the two opposing pads without
 * moving the contact centre or turning the prop. */
export function preparePrecisionGrip(
  context: ICustodyAction, rig: IRig, side: AutoMovieHumanSide,
  owner: Reader.ISubject, grip: Frame, handle: Frame, keys: readonly IFrameKey[],
): { handle: Frame; pose: IAutoMoviePose } | undefined {
  if (!rig.skeleton || !rig.human) return;
  const fit = prepareLimbFit(rig, `${side}Arm`);
  if (!fit) return;
  const parent = Rigid.prepareParent(grip);
  const elbow = Index[`${side}LowerArm`];
  const frames = keys.filter(({ time }) => time <= context.row.interval.end).map(({ time, pose }, index) => ({
    place: Rigid.prepareCompose(pose),
    actor: index === 0 ? owner : context.base(owner.id, { filmSecond: time, side: "left" }),
  }));
  const opposite = Q.multiply(handle.rotation, { x: 1, y: 0, z: 0, w: 0 });
  for (const local of [handle, { position: handle.position, rotation: opposite }]) {
    let closure: IAutoMoviePose | undefined;
    for (const { place, actor } of frames) {
      const middle = actor?.bones?.[elbow];
      if (!actor?.bones || !middle) return;
      const wrist = parent(place(local));
      const result = fit(actor.root, actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] },
        actor.bones, { point: wrist.position, rotation: wrist.rotation, reach: "exact",
          bend: Rigid.preparePoint(actor.root)(middle.worldPosition), contact: grip.position }, context.row.action);
      if (!result.success) {
        closure = undefined;
        break;
      }
      closure ??= result.value.pose;
    }
    if (closure) return { handle: local, pose: closure };
  }
  // Keep the authored orientation and its physical diagnostics.
  return;
}
