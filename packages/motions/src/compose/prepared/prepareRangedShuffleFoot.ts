import {
  type AutoMovieEngineMotionKeyCurve,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePlacePreparedBone } from "../../perform/internal/preparePlacePreparedBone";
import { prepareReadPreparedLimbFrame } from "../../perform/internal/prepareReadPreparedLimbFrame";
import { prepareReadPreparedRotation } from "../../perform/internal/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../perform/internal/prepareReadPreparedVector";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { prepareHumanFootLowest } from "../../posture/internal/prepareHumanFootLowest";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { WALK_REACH_FADE } from "../locomotion/walkReach";
import { prepareWalkLegAnkleRange } from "../locomotion/walkLeg";
import type { IHumanLegKey } from "./IHumanLegKey";
import type { IHumanPathKey } from "./IHumanPathKey";
import type { IHumanShuffle } from "./IHumanShuffle";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { prepareHumanLegTrack } from "./prepareHumanLegTrack";
import { prepareHumanPathKeys } from "./prepareHumanPathKeys";

/** Limit the free ankle through its swings while leaving every plant intact. */
export function prepareRangedShuffleFoot(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  root: IAutoMovieMotionHumanPreparedRoot,
  nominal: IAutoMovieMotionHumanPreparedLimb,
  swings: readonly IHumanShuffle.ISpan[],
): IAutoMovieMotionHumanPreparedLimb {
  const read: ReturnType<typeof prepareReadPreparedLimbFrame> =
    prepareReadPreparedLimbFrame(nominal);
  const swing: ReturnType<typeof prepareSwingAnkle> =
    prepareSwingAnkle(context, side, root, "forefoot");
  const active: (time: number) => IHumanShuffle.ISpan | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(swings);
  const stops: number[] = [
    ...new Set([
      nominal.start,
      ...swings.flatMap(({ start, end }: IHumanShuffle.ISpan): number[] => [start, end]),
      nominal.end,
    ]),
  ].sort((a: number, b: number): number => a - b);
  let changed: boolean = false;
  const path: readonly IHumanPathKey[] = prepareHumanPathKeys(
    (time: number): IAutoMovieRigidTransform => {
      const frame: IAutoMovieRigidTransform = read(time);
      const window: IHumanShuffle.ISpan | undefined = active(time);
      if (window === undefined) return frame;
      const foot: IAutoMovieMotionHumanFoot.IPlacement = {
        ankle: frame.position,
        rotation: frame.rotation,
      };
      const ranged: IAutoMovieMotionHumanFoot.IPlacement = swing(foot, time, window);
      if (ranged === foot) return frame;
      changed = true;
      return { position: ranged.ankle, rotation: ranged.rotation };
    },
    stops,
    [...new Set([...stops, ...nominal.position.times])]
      .sort((a: number, b: number): number => a - b),
  );
  if (!changed) return nominal;

  const position: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "vector",
    keys: path.map(
      ({ type, time, point }: IHumanPathKey): AutoMovieEngineMotionKeyCurve.IVectorKey =>
        ({ type, time, value: point }),
    ),
  });
  const rotation: IAutoMovieMotionHumanPreparedCurve = prepareHumanCurve({
    type: "rotation",
    keys: path.map(
      ({ type, time, rotation }: IHumanPathKey): AutoMovieEngineMotionKeyCurve.IRotationKey =>
        ({ type, time, value: rotation }),
    ),
  });
  return { ...nominal, position, rotation };
}

/** Extend the toes by the swing's heel rise about the toe joint. */
export function prepareRangedShuffleToes(
  context: IAutoMovieMotionHumanActionContext,
  nominal: IAutoMovieMotionHumanPreparedLimb,
  ranged: IAutoMovieMotionHumanPreparedLimb,
): IAutoMovieMotionHumanPreparedJoint {
  const bone = ranged.limb === "leftLeg" ? "leftToes" : "rightToes";
  const [flexion, abduction, twist] = context.entry.posture.joints[bone] ?? [0, 0, 0];
  const flat: ReturnType<typeof prepareReadPreparedRotation> = prepareReadPreparedRotation(nominal.rotation);
  const angled: ReturnType<typeof prepareReadPreparedRotation> = prepareReadPreparedRotation(ranged.rotation);
  return prepareHumanJointTrack({
    start: ranged.start,
    end: ranged.end,
    bone,
    blend: "replace",
    angles: ranged.rotation.times.map((time: number): AutoMovieEngineMotionKeyCurve.IVectorKey => {
      const extension: number = Math.max(0, humanFootPitch(flat(time)) - humanFootPitch(angled(time)));
      return {
        type: extension === 0 ? "stop" : "pass",
        time,
        value: { x: flexion + extension, y: abduction, z: twist },
      };
    }),
  });
}

/** Close the corrected ankle path on the pelvis fitted to that path. */
export function placeRangedShuffleLeg(
  context: IAutoMovieMotionHumanActionContext,
  root: IAutoMovieMotionHumanPreparedRoot,
  track: IAutoMovieMotionHumanPreparedLimb,
): IAutoMovieMotionHumanPreparedLimb {
  const side: AutoMovieHumanSide = track.limb === "leftLeg" ? "left" : "right";
  const read: ReturnType<typeof prepareReadPreparedLimbFrame> =
    prepareReadPreparedLimbFrame(track);
  const keys: readonly IHumanLegKey[] = [...new Set([
    track.start, ...track.position.times, track.end,
  ])].map((time: number): IHumanLegKey => {
    const { position, rotation }: IAutoMovieRigidTransform = read(time);
    return { type: "stop", time, ankle: position, rotation };
  });
  return prepareHumanLegTrack(
    context,
    { side, keys, start: track.start, end: track.end },
    {
      position: track.position,
      rotation: track.rotation,
      parent: prepareShuffleBone(context, root, context.body.chains[track.limb]!.parent!),
    },
  );
}

/** Pitch a swinging foot within its unloaded range and retain its sole height. */
export function prepareSwingAnkle(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  root: IAutoMovieMotionHumanPreparedRoot,
  anchor: "sole" | "forefoot" = "sole",
): (
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  time: number,
  window: IHumanShuffle.ISpan,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const hip: ReturnType<typeof prepareShuffleBone> =
    prepareShuffleBone(context, root, `${side}UpperLeg`);
  const place: (foot: IAutoMovieMotionHumanFoot.IPlacement, rotation: IAutoMovieQuaternion) => IAutoMovieMotionHumanFoot.IPlacement =
    anchor === "sole" ? prepareSolePlacement() : prepareForefootPlacement();
  const limit: ReturnType<ReturnType<typeof prepareWalkLegAnkleRange>> =
    prepareWalkLegAnkleRange(body)(humanFootHeading(entry.feet[side].rotation));
  const share: (u: number) => number = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  return (foot, time, { start, end }): IAutoMovieMotionHumanFoot.IPlacement => {
    if (time <= start || time >= end) return foot;
    const centre: IAutoMovieVector3 = hip(time).position;
    const ranged: IAutoMovieQuaternion = limit(centre, foot.ankle, foot.rotation);
    if (ranged === foot.rotation) return foot;
    const u: number = (time - start) / (end - start);
    const blend: number = share(Math.min(u, 1 - u) / WALK_REACH_FADE);
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(foot.rotation, ranged)(blend);
    const placed: IAutoMovieMotionHumanFoot.IPlacement = place(foot, rotation);
    const final: IAutoMovieQuaternion = limit(centre, placed.ankle, rotation);
    return final === rotation ? placed : place(foot, AutoMovieEngineQuaternion.prepareSlerp(rotation, final)(blend));
  };

  function prepareSolePlacement(): typeof place {
    const lowest: ReturnType<typeof prepareHumanFootLowest> = prepareHumanFootLowest(body, side);
    return (foot, rotation) => {
      const drop: number = Math.max(0, lowest(foot) - lowest({ ankle: foot.ankle, rotation }));
      return { ankle: { ...foot.ankle, y: foot.ankle.y + drop }, rotation };
    };
  }

  function prepareForefootPlacement(): typeof place {
    const point: ReturnType<ReturnType<typeof prepareHumanFootPoint>> =
      prepareHumanFootPoint(body, side, "mtp")();
    return (foot, rotation) => ({
      rotation,
      ankle: AutoMovieEngineVector3.add(foot.ankle, AutoMovieEngineVector3.subtract(
        point(foot), point({ ankle: foot.ankle, rotation }),
      )),
    });
  }
}

/** A prepared body bone carried rigidly with the shuffle's root. */
function prepareShuffleBone(
  context: IAutoMovieMotionHumanActionContext,
  root: IAutoMovieMotionHumanPreparedRoot,
  bone: AutoMovieHumanoidBone,
): (time: number) => IAutoMovieRigidTransform {
  const neutral: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
  };
  const local: IAutoMovieRigidTransform = preparePlacePreparedBone(context.body, bone)(neutral);
  const position: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(root.position);
  const rotation: (t: number) => IAutoMovieQuaternion = prepareReadPreparedRotation(root.rotation);
  return (time: number): IAutoMovieRigidTransform =>
    AutoMovieEngineRigidTransform.prepareCompose({
      position: position(time),
      rotation: rotation(time),
    })(local);
}
