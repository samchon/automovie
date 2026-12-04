import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolveContactEvents,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import {
  prepareHumanPerformanceProp,
} from "../../internal/human-performance-reading/prepareHumanPerformanceProp";
import type { IHumanSweptWeapon } from "./IHumanSweptWeapon";
import { prepareReadHumanFrame } from "../frame-composition/prepareReadHumanFrame";

/*
 * A prepared weapon as the engine's contact search sweeps it: its capsule on
 * the frame of the bone or the prop that carries it, over the part of its
 * window the placed action plays, bounded by the speed it declares.
 *
 * Modeled on fcl's `ContinuousCollisionObject`, a shape on a motion with a
 * motion bound (`tbv_motion_bound_visitor-inl.h`).
 */
export function prepareSweepHumanWeapon(
  self: IAutoMovieMotionHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  weapon: IAutoMovieMotionHumanPreparedWeapon,
): IHumanSweptWeapon {
  const { subject, body } = person.performer;
  const start: number = Math.max(
    segment.offset + weapon.start,
    segment.entryTime,
  );
  const end: number = Math.min(segment.offset + weapon.end, segment.end);
  const carrier: (t: number) => IAutoMovieRigidTransform =
    weapon.prop === undefined
      ? prepareCarried(body, weapon.bone, prepareReadHumanFrame(person))
      : preparePropped(self, weapon.prop);
  function axis(t: number): IAutoMovieResolveContactEvents.IWeaponFrame {
    if (t < start || end <= t) return { position: FAR, tail: FAR };
    return carried(t);
  }
  function carried(t: number): IAutoMovieResolveContactEvents.IWeaponFrame {
    const frame: IAutoMovieRigidTransform = carrier(t);
    const place: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
      AutoMovieEngineRigidTransform.preparePoint(frame);
    return {
      position: place(weapon.tip),
      tail: place(weapon.tail),
    };
  }
  return {
    id: `${subject}|${segment.index}:${weapon.id}`,
    owner: subject,
    // A stop arrests the whole limb, so the capsules on one limb of one action
    // stop together as one part.
    group: `${subject}|${segment.index}:${motionHumanChannel(weapon.bone)}`,
    radius: weapon.radius,
    ...(weapon.tailRadius === undefined
      ? {}
      : { tailRadius: weapon.tailRadius }),
    start,
    end,
    carried,
    position: (t: number): IAutoMovieVector3 => axis(t).position,
    sample: axis,
    tail: (t: number): IAutoMovieVector3 => axis(t).tail!,
    speed:
      (): IAutoMovieResolveContactEvents.Speed =>
      (t: number): number | undefined =>
        t < start ? undefined : t >= end ? 0 : weapon.speed,
  };
}

/*
 * A displayed bone's frame.
 */
function prepareCarried(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
  frame: ReturnType<typeof prepareReadHumanFrame>,
): (t: number) => IAutoMovieRigidTransform {
  const requested: readonly AutoMovieHumanoidBone[] = [bone];
  const index: number = AutoMovieEngineBoneIndex[bone];
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  return (t: number): IAutoMovieRigidTransform =>
    AutoMovieEngineRigidTransform.bone(posed(frame(t).pose)[index]!);
}

/*
 * A displayed prop's frame.
 */
function preparePropped(
  self: IAutoMovieMotionHumanPerformanceState,
  prop: string,
): (t: number) => IAutoMovieRigidTransform {
  return prepareHumanPerformanceProp(self, prop);
}

/*
 * Where a weapon stands outside its window: beyond every body.
 */
const FAR: IAutoMovieVector3 = { x: 1e6, y: 1e6, z: 1e6 };
