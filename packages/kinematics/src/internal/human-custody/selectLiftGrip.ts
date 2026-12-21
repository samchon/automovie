import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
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
import { transverseGrip } from "./transverseGrip";

/** Choose one attachment that fits every authored key of the lift. */
export function selectLiftGrip(
  context: ICustodyAction, rig: IRig, side: AutoMovieHumanSide,
  owner: Reader.ISubject, grip: Frame, handle: Frame, keys: readonly IFrameKey[],
  ball: boolean, diameter?: number,
): { handle: Frame; poses: IAutoMoviePose[] } | undefined {
  if (!rig.skeleton || !rig.human) return;
  const fit = prepareLimbFit(rig, `${side}Arm`);
  if (!fit) return;
  const parent = Rigid.prepareParent(grip);
  const elbow = Index[`${side}LowerArm`];
  const frames = keys.filter(({ time }) => time <= context.row.interval.end).map(({ time, pose }, index) => ({
    place: Rigid.prepareCompose(pose), rotation: pose.rotation,
    actor: index === 0 ? owner : context.base(owner.id, { filmSecond: time, side: "left" }),
  }));
  const options: Frame[] = [handle];
  if (ball) {
    // A sphere admits every diameter. Aim the neutral wrist-to-grip vector
    // from shoulder to centre, then test opposing palm orientations.
    const hand = Index[`${side}Hand`];
    const upper = Index[`${side}UpperArm`];
    if (!V.length(grip.position)) return;
    // Only entry and exit propose candidates, keeping work linear in key count.
    for (const { actor, place, rotation } of frames.length > 1 ? [frames[0]!, frames.at(-1)!] : frames) {
      const wrist = actor?.bones?.[hand];
      const shoulder = actor?.bones?.[upper];
      if (!actor || !wrist || !shoulder) return;
      const centre = place(handle).position;
      const ray = V.subtract(centre, Rigid.preparePoint(actor.root)(shoulder.worldPosition));
      if (!V.length(ray)) continue;
      const axis = V.normalize(ray);
      const rest = Q.multiply(actor.root.rotation, wrist.worldRotation);
      const swing = Rotation.prepareShortestArcFrom(Q.rotateVector(rest, V.normalize(grip.position)))(axis);
      const aligned = Q.multiply(swing, Q.multiply(rest, grip.rotation));
      const local = Q.inverse(rotation);
      const turn = Q.prepareAxisAngle(axis);
      for (const angle of [0, 90, -90, 180])
        options.push({ position: handle.position, rotation: Q.multiply(local, Q.multiply(turn(angle), aligned)) });
    }
  } else if (diameter !== undefined) {
    // Rotate the measured wrist offset into the performer's sagittal
    // plane about the handle. Both palms and both shaft directions are
    // tested against the same attachment throughout the lift.
    const world = frames[0]!.place(handle);
    const direction = Q.rotateVector(Q.multiply(Q.inverse(world.rotation), owner.root.rotation), { x: 0, y: 0, z: 1 });
    const local = Rigid.prepareRelative(handle);
    for (const sign of [1, -1]) {
      const point = parent(local(transverseGrip(handle, diameter, sign, 0))).position;
      const roll = (Math.atan2(direction.z, direction.y) - Math.atan2(point.z, point.y)) / Q.DEG2RAD;
      // The two tangents from the wrist to the shaft cross-section
      // bound the additional approach directions afforded by its radius.
      const radius = Math.hypot(point.y, point.z);
      const tangent = radius > diameter / 2 ? Math.asin(diameter / (2 * radius)) / Q.DEG2RAD : 0;
      for (const degrees of tangent ? [roll, roll + tangent, roll - tangent, roll + 180] : [roll, roll + 180])
        options.push(transverseGrip(handle, diameter, sign, degrees));
    }
  } else {
    // A half turn exchanges the opposing pinch pads.
    options.push({ position: handle.position, rotation: Q.multiply(handle.rotation, { x: 1, y: 0, z: 0, w: 0 }) });
  }
  for (const local of options) {
    const poses: IAutoMoviePose[] = [];
    for (const { place, actor } of frames) {
      const middle = actor?.bones?.[elbow];
      if (!actor?.bones || !middle) return;
      const wrist = parent(place(local));
      const result = fit(actor.root, actor.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] },
        actor.bones, { point: wrist.position, rotation: wrist.rotation, reach: "exact",
          bend: Rigid.preparePoint(actor.root)(middle.worldPosition), contact: grip.position }, context.row.action);
      if (!result.success) break;
      poses.push(result.value.pose);
    }
    if (poses.length && poses.length === frames.length) return { handle: local, poses };
  }
  // Keep the authored orientation and its physical diagnostics.
  return;
}
