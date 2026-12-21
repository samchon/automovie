import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidRomOperations as Rom,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide as Side,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import { motionFailure } from "../motion/motionFailure";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelPose } from "./ITravelPose";
import type { ITravelTrack } from "./ITravelTrack";

// Both feet finish on their own rotated rest stations. During transfer
// the hip frame bisects the feet's headings. A planted ankle stays fixed.
export function prepareTravelTurn(
  clock: ITravelClock, bones: IAutoMovieResolvedBones, degrees: number,
): IAutoMovieResult<ITravelTrack, Registry.IRelative<string>, null> {
  const { entry, exit, lift, period, footfalls } = clock;
  const origin = entry.position;
  function chain(side: Side) {
    const hip = bones[Index[`${side}UpperLeg`]]?.worldPosition;
    const knee = bones[Index[`${side}LowerLeg`]]?.worldPosition;
    const foot = bones[Index[`${side}Foot`]]?.worldPosition;
    if (!hip || !knee || !foot || !(hip.y > knee.y && knee.y > foot.y && foot.y > 0)) return null;
    const thigh = V.distance(hip, knee), shin = V.distance(knee, foot);
    const reach = thigh + shin;
    // The ankle moves at most half the turn relative to its own hip.
    const offset = Math.hypot(hip.x - foot.x, hip.z - foot.z) +
      2 * Math.hypot(foot.x, foot.z) * Math.sin(Math.abs(degrees) * Math.PI / 720);
    if (!(Math.sqrt((reach - offset) * (reach + offset)) > Math.abs(thigh - shin) + lift)) return null;
    return { hip, foot, thigh, shin, reach, difference: (shin - thigh) * (shin + thigh),
      pole: { ...hip, z: hip.z + thigh } };
  }
  const left = chain("left"), right = chain("right");
  if (!left || !right || !(lift > FOOT_BEARING))
    return motionFailure("motion.travel", "reach", degrees, "two legs with room for a turning step",
      "The stance cannot support this change of heading.");
  const legs = { left, right };
  const yaw = Q.prepareSlerp(entry.rotation, exit.rotation);
  const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const wait = 0.25 - Math.sin(Math.asin(1 - 2 * FOOT_BEARING / lift) / 3) / 2;
  const arc = degrees * Math.PI / 180;
  function at(t: number): ITravelPose {
    const i = t < period ? 0 : 1;
    const { side, time, leave } = footfalls[i]!;
    const duration = time - leave;
    const u = Math.min(1, Math.max(0, (t - leave) / duration));
    const v = Math.min(1, Math.max(0, (u - wait) / (1 - 2 * wait)));
    const weight = Unit.smoothstep(v);
    const rate = arc * 3 * v * (1 - v) / (duration * (1 - 2 * wait));
    const rotation = yaw((i + weight) / 2);
    const root = { position: { ...origin }, rotation };
    const liftAt = lift * Unit.smoothstep(2 * Math.min(u, 1 - u));
    let drop = 0;
    function goal(name: Side): Goal {
      const leg = legs[name];
      const moving = name === side;
      const planted = !moving || t <= leave || t >= time;
      const frame = moving ? yaw(weight) : i === 0 ? entry.rotation : exit.rotation;
      const foot = Q.rotateVector(frame, leg.foot);
      if (moving) foot.y += liftAt;
      const hip = Q.rotateVector(rotation, leg.hip);
      const offset = Math.hypot(hip.x - foot.x, hip.z - foot.z);
      const depth = Math.sqrt((leg.reach - offset) * (leg.reach + offset));
      drop = Math.max(drop, hip.y - foot.y - depth);
      return { point: V.add(origin, foot), rotation: { ...frame }, reach: "exact", planted,
        bend: V.add(origin, Q.rotateVector(rotation, leg.pole)),
        ...(planted && { contact: { x: 0, y: -foot.y, z: 0 } }) };
    }
    const limbs = { leftLeg: goal("left"), rightLeg: goal("right") };
    root.position.y -= drop;
    limbs.leftLeg.bend!.y -= drop;
    limbs.rightLeg.bend!.y -= drop;
    // Pitch the lifted foot down only by the excess over unloaded dorsiflexion
    // so turning lifts respect the unloaded ankle limit without discontinuous toe-off.
    const active: Goal = side === "left" ? limbs.leftLeg : limbs.rightLeg;
    if (!active.planted && active.rotation) {
      const leg = legs[side];
      const hip = V.add(root.position, Q.rotateVector(rotation, leg.hip));
      const local = Q.rotateVector(Q.inverse(active.rotation), V.subtract(active.point, hip));
      const height = -local.y;
      const span = Math.hypot(local.x, local.z, height);
      if (span > 0) {
        const cosine = (span * span + leg.difference) / (2 * span * leg.shin);
        const angle = Math.acos(Math.max(-1, Math.min(1, cosine))) - Math.atan2(local.z, height);
        const toe = Math.max(0, angle / Q.DEG2RAD - Rom.ANKLE_DORSIFLEXION.unloaded);
        if (toe > 0) active.rotation = Q.multiply(active.rotation, pitch(toe));
      }
    }
    return { root, limbs, velocity: drop > 0 && rate !== 0 ? null : { x: 0, y: 0, z: 0 },
      angularVelocity: { x: 0, y: rate, z: 0 }, joints: [] };
  }
  return { success: true, value: { at, footfalls: footfalls.map(({ time, side }) => {
    const foot = Q.rotateVector(exit.rotation, legs[side].foot);
    return { time, side, point: { x: origin.x + foot.x, y: origin.y, z: origin.z + foot.z },
      velocity: { x: 0, y: 0, z: 0 } };
  }) } };
}
