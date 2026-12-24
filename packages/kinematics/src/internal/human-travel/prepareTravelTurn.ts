import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryHumanoidRomOperations as Rom,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
  AutoMovieHumanSide as Side,
} from "@automovie/interface";

import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import { motionFailure } from "../motion/motionFailure";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelEntry } from "./ITravelEntry";
import type { ITravelPose } from "./ITravelPose";
import type { ITravelTrack } from "./ITravelTrack";
import { travelBearingWait } from "./travelBearingWait";

// Both feet finish on their own rotated rest stations. During transfer
// the hip frame bisects the feet's headings. A planted ankle stays fixed.
export function prepareTravelTurn(
  clock: ITravelClock, bones: IAutoMovieResolvedBones, degrees: number, entryPose?: ITravelEntry,
): IAutoMovieResult<ITravelTrack, Registry.IRelative<string>, null> {
  const { entry, exit, lift, period, footfalls } = clock;
  const origin = entry.position;
  function chain(side: Side) {
    const hip = bones[Index[`${side}UpperLeg`]]?.worldPosition;
    const knee = bones[Index[`${side}LowerLeg`]]?.worldPosition;
    const foot = bones[Index[`${side}Foot`]]?.worldPosition;
    if (
      !hip ||
      !knee ||
      !foot ||
      !(hip.y > knee.y &&
      knee.y > foot.y &&
      foot.y > 0)
    )
      return null;
    const thigh = V.distance(hip, knee), shin = V.distance(knee, foot);
    const reach = thigh + shin;
    // The ankle moves at most half the turn relative to its own hip.
    const offset = Math.hypot(hip.x - foot.x, hip.z - foot.z) +
      2 * Math.hypot(foot.x, foot.z) * Math.sin(Math.abs(degrees) * Math.PI / 720);
    if (
      !(Math.sqrt((reach - offset) * (reach + offset)) >
      Math.abs(thigh - shin) + lift)
    )
      return null;
    return {
      hip,
      foot,
      thigh,
      shin,
      reach,
      difference: (shin - thigh) * (shin + thigh),
      pole: { ...hip, z: hip.z + thigh },
    };
  }
  const left = chain("left"), right = chain("right");
  if (!left || !right || !(lift > FOOT_BEARING))
    return motionFailure("motion.travel", "reach", degrees, "two legs with room for a turning step",
      "The stance cannot support this change of heading.");
  const legs = { left, right };
  const yaw = Q.prepareSlerp(entry.rotation, exit.rotation);
  const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const wait = travelBearingWait(lift);
  const arc = degrees * Math.PI / 180;
  const enteredRootOffset = entryPose
    ? V.subtract(entryPose.root.position, origin)
    : undefined;
  const enteredFootPos = entryPose
    ? {
        left: V.subtract(entryPose.ankles.left.position, origin),
        right: V.subtract(entryPose.ankles.right.position, origin),
      }
    : undefined;
  const enteredFootSlerp = entryPose
    ? {
        left: Q.prepareSlerp(entryPose.ankles.left.rotation, exit.rotation),
        right: Q.prepareSlerp(entryPose.ankles.right.rotation, exit.rotation),
      }
    : undefined;
  const enteredJoints = entryPose?.joints.filter((j) => !/Leg|Foot|Toes/.test(j.bone)) ??
    [];
  function at(t: number): ITravelPose {
    const i = t < period ? 0 : 1;
    const { side, time, leave } = footfalls[i]!;
    const duration = time - leave;
    const u = Math.min(1, Math.max(0, (t - leave) / duration));
    const v = Math.min(1, Math.max(0, (u - wait) / (1 - 2 * wait)));
    const weight = Unit.smoothstep(v);
    const rate = arc * 3 * v * (1 - v) / (duration * (1 - 2 * wait));
    const rotation = yaw((i + weight) / 2);
    const rootPos = { ...origin };
    const blendRem = entryPose && i === 0 ? 1 - weight : 0;
    if (enteredRootOffset && blendRem > 0) {
      rootPos.x += enteredRootOffset.x * blendRem;
      rootPos.y += enteredRootOffset.y * blendRem;
      rootPos.z += enteredRootOffset.z * blendRem;
    }
    const root = { position: rootPos, rotation };
    const liftAt = lift * Unit.smoothstep(2 * Math.min(u, 1 - u));
    let drop = 0;
    function goal(name: Side): Goal {
      const leg = legs[name];
      const moving = name === side;
      const planted = !moving || t <= leave || t >= time;
      const targetFoot = Q.rotateVector(exit.rotation, leg.foot);
      let frame: typeof exit.rotation;
      let foot: typeof targetFoot;
      if (entryPose && enteredFootPos && enteredFootSlerp) {
        if (moving) {
          frame = enteredFootSlerp[name](weight);
          foot =
            V.addScaled(enteredFootPos[name], V.subtract(targetFoot, enteredFootPos[name]), weight);
        } else if (i === 0) {
          frame = entryPose.ankles[name].rotation;
          foot = { ...enteredFootPos[name] };
        } else {
          frame = exit.rotation;
          foot = targetFoot;
        }
      } else {
        frame = moving ? yaw(weight) : i === 0 ? entry.rotation : exit.rotation;
        foot = Q.rotateVector(frame, leg.foot);
      }
      if (moving) foot.y += liftAt;
      const worldFoot = V.add(origin, foot);
      const worldHip = V.add(root.position, Q.rotateVector(rotation, leg.hip));
      const offset = Math.hypot(
        worldHip.x - worldFoot.x,
        worldHip.z - worldFoot.z,
      );
      const depth = Math.sqrt(
        Math.max(0, (leg.reach - offset) * (leg.reach + offset)),
      );
      drop = Math.max(drop, worldHip.y - worldFoot.y - depth);
      return {
        point: worldFoot,
        rotation: { ...frame },
        reach: "exact",
        planted,
        bend: V.add(root.position, Q.rotateVector(rotation, leg.pole)),
        ...(planted && { contact: { x: 0, y: -foot.y, z: 0 } }),
      };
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
      const local = Q.rotateVector(
        Q.inverse(active.rotation),
        V.subtract(active.point, hip),
      );
      const height = -local.y;
      const span = Math.hypot(local.x, local.z, height);
      if (span > 0) {
        const cosine = (span * span + leg.difference) / (2 * span * leg.shin);
        const angle = Math.acos(Math.max(-1, Math.min(1, cosine))) -
          Math.atan2(local.z, height);
        const toe = Math.max(
          0,
          angle / Q.DEG2RAD - Rom.ANKLE_DORSIFLEXION.unloaded,
        );
        if (toe > 0) active.rotation = Q.multiply(active.rotation, pitch(toe));
      }
    }
    const outJoints = enteredJoints.length && blendRem > 0
      ? enteredJoints.map((ej) => ({
          bone: ej.bone,
          flexion: ej.flexion !== null ? ej.flexion * blendRem : null,
          abduction: ej.abduction !== null ? ej.abduction * blendRem : null,
          twist: ej.twist !== null ? ej.twist * blendRem : null,
        }))
      : [];
    return {
      root,
      limbs,
      velocity: (drop > 0 || (enteredRootOffset !== undefined && blendRem > 0)) && rate !== 0
        ? null
        : { x: 0, y: 0, z: 0 },
      angularVelocity: { x: 0, y: rate, z: 0 },
      joints: outJoints,
    };
  }
  return {
    success: true,
    value: {
      at,
      footfalls: footfalls.map(({ time, side }) => {
        const foot = Q.rotateVector(exit.rotation, legs[side].foot);
        return {
          time,
          side,
          point: { x: origin.x + foot.x, y: origin.y, z: origin.z + foot.z },
          velocity: { x: 0, y: 0, z: 0 },
        };
      }),
    },
  };
}
