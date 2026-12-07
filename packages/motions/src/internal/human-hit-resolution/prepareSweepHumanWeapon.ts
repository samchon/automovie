import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolveContactEvents,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { prepareReadHumanFrame } from "../frame-composition/prepareReadHumanFrame";
import {
  prepareHumanPerformanceProp,
} from "../human-performance-reading/prepareHumanPerformanceProp";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanSweptWeapon } from "./IHumanSweptWeapon";
import { FAR } from "./prepare-sweep-human-weapon/FAR";
import { prepareCarried } from "./prepare-sweep-human-weapon/prepareCarried";

/**
 * A prepared weapon as the engine's contact search sweeps it: its capsule on
 * the frame of the bone or the prop that carries it, over the part of its
 * window the placed action plays, bounded by the speed it declares.
 *
 * Modeled on fcl's `ContinuousCollisionObject`, a shape on a motion with a
 * motion bound (`tbv_motion_bound_visitor-inl.h`).
 */
export function prepareSweepHumanWeapon(
  self: IHumanPerformanceState,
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
      : prepareHumanPerformanceProp(self, weapon.prop);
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
  const tipRadius: number = weapon.radius;
  const tailRadius: number = weapon.tailRadius ?? weapon.radius;
  function capsuleBounds(
    frame: IAutoMovieResolveContactEvents.IWeaponFrame,
    pad: number,
  ): IAutoMovieResolveContactEvents.IBounds {
    const tip: IAutoMovieVector3 = frame.position;
    const endPoint: IAutoMovieVector3 = frame.tail!;
    const r0: number = tipRadius + pad;
    const r1: number = tailRadius + pad;
    return {
      min: {
        x: Math.min(tip.x - r0, endPoint.x - r1),
        y: Math.min(tip.y - r0, endPoint.y - r1),
        z: Math.min(tip.z - r0, endPoint.z - r1),
      },
      max: {
        x: Math.max(tip.x + r0, endPoint.x + r1),
        y: Math.max(tip.y + r0, endPoint.y + r1),
        z: Math.max(tip.z + r0, endPoint.z + r1),
      },
    };
  }
  function bounds(
    from: number,
    to: number,
  ): IAutoMovieResolveContactEvents.IBounds | undefined {
    const a: number = Math.max(start, from);
    const b: number = Math.min(end, to);
    if (a > b) return undefined;
    if (a === b) return capsuleBounds(carried(a), 0);
    if (weapon.speed < 0 || weapon.speed === Infinity) return undefined;
    const mid: number = (a + b) / 2;
    const pad: number =
      weapon.speed * ((b - a) / 2) * (1 + 4 * Number.EPSILON);
    return capsuleBounds(carried(mid), pad);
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
    bounds,
    speed:
      (): IAutoMovieResolveContactEvents.Speed =>
      (t: number): number | undefined =>
        t < start ? undefined : t >= end ? 0 : weapon.speed,
  };
}
