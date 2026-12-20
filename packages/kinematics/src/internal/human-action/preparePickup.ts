import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IArmTrack } from "../human-custody/IArmTrack";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IRig } from "../performance/retainedRigs";
import { prepareArmPath } from "./prepareArmPath";
import type { prepareLimbFit } from "./prepareLimbFit";

/** Fit the grip once. Before contact the free arm travels in clinical coordinates. */
export function preparePickup(
  track: IArmTrack,
  rig: IRig,
  grip: Frame,
  bind: typeof prepareLimbFit,
): IGoalTrack["pickup"] {
  const { pickup, side, start, end, action } = track;
  const { skeleton, resolve } = rig;
  if (!pickup || !rig.human || !skeleton || !resolve) return;
  const { opening, closure } = pickup;
  if (pickup.fitted)
    return prepareArmPath(side, resolve, start, end, opening.motion?.pose, pickup.fitted, grip.position);
  const arm = [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`] as const;
  const elbow = Index[arm[1]];
  const middle = closure.bones?.[elbow];
  const target = track.at({ filmSecond: end }, closure);
  const fit = bind(rig, `${side}Arm`);
  if (!middle || !closure.bones || !target || !fit) return;
  const wrist = Rigid.prepareParent(grip)(target);
  const result = fit(closure.root, closure.motion?.pose ?? { skeleton: skeleton.id, root: null, joints: [] },
    closure.bones, { point: wrist.position, rotation: wrist.rotation, reach: "exact",
      bend: track.bend?.({ filmSecond: end }, closure, target) ?? Rigid.preparePoint(closure.root)(middle.worldPosition),
      contact: grip.position }, action);
  // An unavailable closure cannot authorize a joint path. Preserve the
  // original world-space request and its diagnostic at the sampled time.
  if (!result.success) return;
  return prepareArmPath(side, resolve, start, end, opening.motion?.pose, result.value.pose, grip.position);
}
