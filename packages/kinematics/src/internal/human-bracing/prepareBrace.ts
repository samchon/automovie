import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame as Rest } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMovieResult,
  IAutoMovieJointPose as Joint,
  IAutoMoviePerformanceReader as Reader,
  AutoMovieHumanSide as Side,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { footBend } from "../human-support/footBend";
import { supportSwing } from "../human-support/supportSwing";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";

// Stepping foot lift at mid-swing, metres (provisional shuffle clearance).
const LIFT: number = 0.03;
// Swing share of the lead to set (Perry & Burnfield 2010, ch. 1; Pachi & Ji 2005).
const SWING_SHARE: number = 0.8;
const DEFAULT_STAGGER: number = 0.3;
const DEFAULT_KNEE_DEG: number = 25;
const DEFAULT_LEAN_DEG: number = 10;
const ZERO: Vector = { x: 0, y: 0, z: 0 };

/**
 * Prepare an anticipatory braced stance: the front foot stays planted while the
 * rear foot steps back along the expected force line with a floor-cleared swing,
 * the pelvis lowers and shifts over the new base, the trunk inclines toward the
 * force, and both guard arms rise smoothly ahead of the sternum.
 */
export function prepareBrace(
  action: IHumanAction,
  part: Extract<IHumanAction.Part, { type: "brace" }>,
  rig: IRig,
  root: Frame,
  entered: readonly Joint[],
  station?: (id: string, site?: string) => Frame | undefined,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row } = action;
  const { performer, action: actionName, interval } = row;
  const fail = (kind: string, reason: string, field: string = "time") =>
    motionFailure(
      "motion.brace",
      kind,
      actionName,
      "a measured standing brace",
      reason,
      ["props", field],
    );
  if (!rig.resolve || !rig.skeleton || !rig.human)
    return fail("reference", "Bracing requires a measured human rig.");
  if (root.rotation.x !== 0 || root.rotation.z !== 0)
    return fail("base", "Bracing requires a level standing entry.");

  const start: number = row.entry;
  const end: number = interval.end;
  const set: number | undefined = row.instants.find(
    (instant) => instant.name === part.props.time,
  )?.filmSecond;
  if (set === undefined || set <= start)
    return fail("timing", "The brace set instant must occur after action entry.");
  const setTime: number = set;

  const bones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [...entered],
  });
  const world = Rigid.prepareCompose(root);
  const worldPoint = Rigid.preparePoint(root);

  function measureLeg(side: Side) {
    const upper = bones[Index[`${side}UpperLeg`]];
    const lower = bones[Index[`${side}LowerLeg`]];
    const foot = bones[Index[`${side}Foot`]];
    if (!upper || !lower || !foot) return undefined;
    const hip = Q.rotateVector(root.rotation, upper.worldPosition);
    const thigh: number = V.distance(upper.worldPosition, lower.worldPosition);
    const shin: number = V.distance(lower.worldPosition, foot.worldPosition);
    if (thigh <= 0 || shin <= 0) return undefined;
    const pole = V.add(
      hip,
      Q.rotateVector(root.rotation, { x: 0, y: 0, z: thigh }),
    );
    const initial: Frame = world(Rigid.bone(foot));
    const knee = worldPoint(lower.worldPosition);
    return {
      side,
      hip,
      pole,
      knee,
      thigh,
      shin,
      reach: thigh + shin,
      inner: Math.abs(thigh - shin),
      initial,
    };
  }

  const leftLeg = measureLeg("left");
  const rightLeg = measureLeg("right");
  if (!leftLeg || !rightLeg)
    return fail("reference", "Both leg chains must be measured for bracing.");
  const legs = { left: leftLeg, right: rightLeg };

  const leftShoulder = bones[Index.leftUpperArm];
  const rightShoulder = bones[Index.rightUpperArm];
  const shoulderWidth: number = leftShoulder && rightShoulder
    ? V.distance(leftShoulder.worldPosition, rightShoulder.worldPosition)
    : 0.36;

  const middle: Vector = V.scale(
    V.add(leftLeg.initial.position, rightLeg.initial.position),
    0.5,
  );
  const forwardAxis: Vector = horizontalUnit(
    Q.rotateVector(root.rotation, { x: 0, y: 0, z: 1 }),
    { x: 0, y: 0, z: 1 },
  );
  const leftAxis: Vector = horizontalUnit(
    Q.rotateVector(root.rotation, { x: 1, y: 0, z: 0 }),
    { x: 1, y: 0, z: 0 },
  );

  let sourcePoint: Vector | undefined;
  const target = part.anticipation.target;
  if (target) {
    if (target.kind === "point") {
      sourcePoint =
        target.frame === "world" ? target.at : worldPoint(target.at);
    } else if (target.kind === "person") {
      sourcePoint = station?.(target.subject)?.position;
    } else if (target.kind === "prop") {
      sourcePoint = station?.(target.subject, target.point)?.position;
    }
  }
  const toward: Vector = sourcePoint
    ? horizontalUnit(V.subtract(sourcePoint, middle), forwardAxis)
    : forwardAxis;

  const stagger: number = row.variations.find((v) => v.key === "brace.stagger")?.value ??
    DEFAULT_STAGGER;
  const kneeDeg: number = row.variations.find((v) => v.key === "brace.knee")?.value ??
    DEFAULT_KNEE_DEG;
  const leanDeg: number = row.variations.find((v) => v.key === "brace.lean")?.value ??
    DEFAULT_LEAN_DEG;

  const back: Side = V.dot(V.subtract(leftLeg.initial.position, rightLeg.initial.position), toward) < 0
    ? "left"
    : "right";
  const front: Side = back === "left" ? "right" : "left";
  const out: Vector = V.scale(leftAxis, back === "left" ? 1 : -1);
  const rearLeg = legs[back];
  const across: number = Math.abs(
    V.dot(V.subtract(leftLeg.initial.position, rightLeg.initial.position), out),
  );
  const widen: number = Math.max(0, shoulderWidth - across);
  const rearGoalPos: Vector = V.add(
    rearLeg.initial.position,
    V.add(V.scale(toward, -stagger * rearLeg.reach), V.scale(out, widen)),
  );
  const rearGoal: Frame = {
    position: rearGoalPos,
    rotation: rearLeg.initial.rotation,
  };

  const lead: number = set - start;
  const transfer: number = ((1 - SWING_SHARE) * lead) / 2;
  const swingStart: number = start + transfer;
  const swingEnd: number = set - transfer;
  const rest = Sampling.prepareMinimumJerk();
  const swing = supportSwing(
    rearLeg.initial,
    rearGoal,
    swingStart,
    swingEnd,
    LIFT,
    rest,
    undefined,
    true,
  );
  if (!swing)
    return fail("range", "The bracing step exceeds the representable range.");

  const bent: number = Math.sqrt(
    rearLeg.thigh * rearLeg.thigh + rearLeg.shin * rearLeg.shin +
    2 * rearLeg.thigh * rearLeg.shin * Math.cos(kneeDeg * Q.DEG2RAD),
  );
  const drop: number = Math.max(0, rearLeg.reach - bent);
  const midGoal: Vector = V.scale(
    V.add(legs[front].initial.position, rearGoalPos),
    0.5,
  );
  const midDelta: Vector = V.subtract(midGoal, middle);
  const goalPos: Vector = {
    x: root.position.x + midDelta.x,
    y: root.position.y - drop,
    z: root.position.z + midDelta.z,
  };

  // Keep pelvis below both ankle reach spheres and above folded reach.
  function clampPelvis(
    pos: Vector,
    vel: Vector,
    leftPos: Vector,
    rightPos: Vector,
    leftVel: Vector,
    rightVel: Vector,
  ): boolean {
    let kink = false;
    for (const side of ["left", "right"] as const) {
      const chain = legs[side];
      const footPos = side === "left" ? leftPos : rightPos;
      const footVel = side === "left" ? leftVel : rightVel;
      const d = V.subtract(V.add(pos, chain.hip), footPos);
      const horiz: number = Math.hypot(d.x, d.z);
      const maxRatio: number = 1 - 1e-4;
      const ratio: number = Math.min(maxRatio, horiz / chain.reach);
      const h: number = chain.reach * Math.sqrt((1 - ratio) * (1 + ratio));
      const ceiling: number = footPos.y + h - chain.hip.y;
      if (ceiling < pos.y) {
        pos.y = ceiling;
        vel.y =
          footVel.y - (d.x * (vel.x -
          footVel.x) +
          d.z * (vel.z -
          footVel.z)) / h;
        kink = false;
      } else if (ceiling === pos.y) {
        kink = true;
      }
    }
    return kink;
  }

  const forwardDot: number = V.dot(toward, forwardAxis);
  const incline: number = leanDeg * forwardDot;
  const catchBody: boolean = part.props.kind === "catchBody";
  const armTargets: Readonly<Partial<Record<Bone, readonly [number, number, number]>>> = {
    spine: [incline * 0.5, 0, 0],
    chest: [incline * 0.5, 0, 0],
    leftUpperArm: catchBody ? [38, 18, 10] : [48, 16, 0],
    rightUpperArm: catchBody ? [38, 18, 10] : [48, 16, 0],
    leftLowerArm: catchBody ? [62, 0, -30] : [72, 0, 15],
    rightLowerArm: catchBody ? [62, 0, -30] : [72, 0, 15],
  };
  const entryMap = new Map(entered.map((joint) => [joint.bone, joint]));
  const channels = (Object.keys(armTargets) as Bone[])
    .filter((bone) => rig.parents.has(bone))
    .map((bone) => {
      const base = Rest[bone];
      const prior = entryMap.get(bone);
      const [tf, ta, tt] = armTargets[bone]!;
      const sf: number = prior?.flexion ?? base?.flexion?.neutral ?? 0;
      const sa: number = prior?.abduction ?? base?.abduction?.neutral ?? 0;
      const st: number = prior?.twist ?? base?.twist?.neutral ?? 0;
      return { bone, sf, sa, st, df: tf - sf, da: ta - sa, dt: tt - st };
    });

  const support: Reader.IContact["support"] = {
    kind: "ground",
    height: root.position.y,
  };
  const contacts: Reader.IContact[] = [];
  const frontPart: Reader.IContact["part"] = `${front}Foot`;
  const rearPart: Reader.IContact["part"] = `${back}Foot`;
  if (start < end) {
    contacts.push({
      performer,
      action: actionName,
      part: frontPart,
      kind: "plant",
      counterpart: null,
      start,
      end,
      support,
    });
    if (start < swingStart) {
      contacts.push({
        performer,
        action: actionName,
        part: rearPart,
        kind: "plant",
        counterpart: null,
        start,
        end: Math.min(swingStart, end),
        support,
      });
    }
    if (swingEnd < end && swingEnd < set) {
      contacts.push({
        performer,
        action: actionName,
        part: rearPart,
        kind: "pivot",
        counterpart: null,
        socket: "ball",
        start: swingEnd,
        end: Math.min(set, end),
        support,
      });
    }
    if (set <= end) {
      contacts.push({
        performer,
        action: actionName,
        part: rearPart,
        kind: "plant",
        counterpart: null,
        start: set,
        end,
        support,
      });
    }
  }
  const footfalls: Reader.IFootfall[] = swingEnd <= end
    ? [
        {
          id: JSON.stringify([
            performer,
            actionName,
            row.occurrence.path,
            row.occurrence.iterations,
            "brace",
            0,
          ]),
          performer,
          filmSecond: swingEnd,
          foot: rearPart,
          point: rearGoalPos,
          velocity: ZERO,
        },
      ]
    : [];
  const knots: number[] = [...new Set([start, swingStart, (swingStart + swingEnd) / 2, swingEnd, set, end])]
    .filter((t) => t >= start && t <= end)
    .sort((a, b) => a - b);

  function footAt(side: Side, second: number, left: boolean) {
    const leg = legs[side];
    if (side === front)
      return { frame: leg.initial, velocity: ZERO, planted: true };
    if (second < swingStart || (second === swingStart && left))
      return { frame: leg.initial, velocity: ZERO, planted: true };
    if (second > swingEnd || (second === swingEnd && !left))
      return { frame: rearGoal, velocity: ZERO, planted: true };
    const sample = swing!(second);
    return { frame: sample.frame, velocity: sample.velocity, planted: false };
  }

  function at(second: number, left: boolean): ITravelPose {
    const clamped: number = Math.min(setTime, Math.max(start, second));
    const u: number = (clamped - start) / lead;
    const s: number = rest.share(u);
    const rate: number = second > start && second < setTime
      ? rest.rate(u) / lead
      : 0;
    const l = footAt("left", second, left);
    const r = footAt("right", second, left);
    const pos: Vector = {
      x: root.position.x + (goalPos.x - root.position.x) * s,
      y: root.position.y + (goalPos.y - root.position.y) * s,
      z: root.position.z + (goalPos.z - root.position.z) * s,
    };
    const vel: Vector = {
      x: (goalPos.x - root.position.x) * rate,
      y: (goalPos.y - root.position.y) * rate,
      z: (goalPos.z - root.position.z) * rate,
    };
    const kink: boolean = clampPelvis(
      pos,
      vel,
      l.frame.position,
      r.frame.position,
      l.velocity,
      r.velocity,
    );
    const joints: Joint[] = new Array(channels.length);
    for (let i = 0; i < channels.length; ++i) {
      const ch = channels[i]!;
      joints[i] = {
        bone: ch.bone,
        flexion: ch.sf + ch.df * s,
        abduction: ch.sa + ch.da * s,
        twist: ch.st + ch.dt * s,
      };
    }
    function legGoal(side: Side): IAutoMovieHumanLimbGoal {
      const foot = side === "left" ? l : r;
      const chain = legs[side];
      const hip = V.add(pos, chain.hip);
      const pole = V.add(pos, chain.pole);
      const bend = footBend(hip, foot.frame, chain.thigh, chain.shin, pole);
      return {
        point: foot.frame.position,
        rotation: foot.frame.rotation,
        reach: "exact",
        planted: foot.planted,
        bend,
      };
    }
    return {
      root: { position: pos, rotation: root.rotation },
      velocity: kink ? null : vel,
      angularVelocity: ZERO,
      joints,
      limbs: { leftLeg: legGoal("left"), rightLeg: legGoal("right") },
    };
  }

  return { success: true, value: { at, contacts, footfalls, knots } };
}

function horizontalUnit(v: Vector, fallback: Vector): Vector {
  const length: number = Math.hypot(v.x, v.z);
  return length > 1e-6 ? { x: v.x / length, y: 0, z: v.z / length } : fallback;
}
