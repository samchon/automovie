import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { poseCurve } from "./poseCurve";
import { plantedLeg } from "./plantedLeg";
import { prepareLimbFit } from "./prepareLimbFit";
import type { poseKeys } from "./poseKeys";

type Keys = NonNullable<ReturnType<typeof poseKeys>>;

/**
 * Rotate about the hip line and translate by the change of a planted leg's vertical and forward projections.
 *
 * @param pivots Whether each foot turns with the pelvis about its own ball. Both soles stay when absent.
 */
export function prepareTrunkPivot(
  track: Keys, root: Frame, entered: readonly IAutoMovieJointPose[], rig: IRig,
  full: number, release: number, pitch: number, shift: number, knee: number, ankle: number, drop: number,
  recoil?: number,
  raised = false,
  yaw = 0,
  shiftX = 0,
  pivots = false,
): IAutoMovieResult<Keys, IAutoMovieCompilerFinding, null> {
  const bones = rig.skeleton && rig.resolve?.({ skeleton: rig.skeleton.id, root: null, joints: [...entered] });
  const stance = () => motionFailure("motion.trunk", "base", "hips", "parallel straight planted legs",
    "This posture needs an independent fit of each leg.");
  if (!bones) return stance();
  const posedLegs = entered.some((j) => (/Leg|Foot/.test(j.bone) || j.bone === "hips") &&
    (j.flexion || j.abduction || j.twist));
  if (posedLegs || (shift !== 0 && drop !== 0) || yaw !== 0 || shiftX !== 0) {
    if (raised) return stance();
    const leftFit = prepareLimbFit(rig, "leftLeg");
    const rightFit = prepareLimbFit(rig, "rightLeg");
    const skeletonId = rig.skeleton?.id;
    const resolve = rig.resolve;
    if (!leftFit || !rightFit || !skeletonId || !resolve) return stance();
    const world = Rigid.prepareCompose(root);
    const fits = [leftFit, rightFit] as const;
    const legs: {
      side: "left" | "right";
      hip: Vector;
      knee: Vector;
      foot: Vector;
      thigh: number;
      calf: number;
      length: number;
      ball: Vector;
      goal: { point: Vector; rotation: Frame["rotation"]; bend: Vector; planted: true; reach: "exact" };
    }[] = [];
    for (const side of ["left", "right"] as const) {
      const h = bones[Index[`${side}UpperLeg`]], s = bones[Index[`${side}LowerLeg`]], f = bones[Index[`${side}Foot`]];
      if (!h || !s || !f) return stance();
      const thigh = V.distance(h.worldPosition, s.worldPosition);
      const calf = V.distance(s.worldPosition, f.worldPosition);
      const length = thigh + calf;
      if (!(thigh > 0 && calf > 0 && Number.isFinite(length))) return stance();
      const ball = pivots ? rigSite(rig, bones, side === "left" ? "ballLeft" : "ballRight")?.position : f.worldPosition;
      if (!ball) return motionFailure("motion.trunk", "reference", side, "a measured ball of the foot",
        "The foot has no point to pivot on.", ["feet"]);
      const ankleWorld = world(Rigid.bone(f));
      const bend = Rigid.preparePoint(root)({ ...s.worldPosition, z: s.worldPosition.z + length });
      legs.push({ side, hip: h.worldPosition, knee: s.worldPosition, foot: f.worldPosition, thigh, calf, length, ball,
        goal: { point: ankleWorld.position, rotation: ankleWorld.rotation, bend, planted: true, reach: "exact" } });
    }
    const pivot = V.scale(V.add(legs[0]!.hip, legs[1]!.hip), 0.5);
    let targetDrop = drop;
    if (knee > 0 && targetDrop === 0) {
      const rad = knee * Q.DEG2RAD;
      // The requested angle fixes the final chord. Subtract the entered
      // horizontal offset before comparing heights on already bent legs.
      const drops = legs.map((leg) => {
        const d = V.subtract(leg.hip, leg.foot);
        const chord2 = leg.thigh ** 2 + leg.calf ** 2 + 2 * leg.thigh * leg.calf * Math.cos(rad);
        return d.y - Math.sqrt(chord2 - d.x ** 2 - d.z ** 2);
      });
      if (!drops.every(Number.isFinite)) return stance();
      targetDrop = (drops[0]! + drops[1]!) / 2;
    }
    const weight = poseCurve(track.times.map((second) => ({
      second, value: second >= full && second <= release ? 1 : 0,
    })), Sampling.prepareMinimumJerk());
    const rise = full - track.start;
    const ratio = recoil === undefined ? 1 : recoil * rise / (2 * Math.abs(pitch));
    const maxLen = Math.max(legs[0]!.length, legs[1]!.length);
    if (!(ratio > 0 && Number.isFinite(ratio) &&
        Number.isFinite((weight.speed + (recoil ?? 0)) * (maxLen + Math.abs(shift) + Math.abs(shiftX) + Math.abs(pitch) + Math.abs(yaw) + knee))))
      return motionFailure("motion.trunk", "range", pitch || yaw || shiftX, "a representable posture rate", "The ramps are too short.");
    const turnX = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
    const turnY = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    const pitchSpin = pitch * Q.DEG2RAD;
    const yawSpin = yaw * Q.DEG2RAD;
    const enteredMap = new Map(entered.map((j) => [j.bone, j]));
    /** The ankle from the ball that its foot turns on. */
    function leverAt(leg: typeof legs[number], u: number): Vector {
      return Q.rotateVector(turnY(pivots ? yaw * u : 0), V.subtract(leg.foot, leg.ball));
    }
    function goalAt(leg: typeof legs[number], u: number): typeof leg.goal {
      if (yaw === 0) return leg.goal;
      const foot = V.add(leg.ball, leverAt(leg, u));
      // The knee goes halfway between the pelvis and the foot.
      const bend = Rigid.preparePoint(root)(V.add(V.add(leg.knee, V.subtract(foot, leg.foot)),
        Q.rotateVector(turnY(yaw * u * (pivots ? 1 : 0.5)), { x: 0, y: 0, z: leg.length })));
      return pivots ? { ...leg.goal, bend, point: Rigid.preparePoint(root)(foot),
        rotation: Q.multiply(root.rotation, Q.multiply(turnY(yaw * u), Q.multiply(Q.inverse(root.rotation), leg.goal.rotation))) }
        : { ...leg.goal, bend };
    }
    function kinematics(u: number, rate: number) {
      const rotation = yaw === 0
        ? turnX(pitch * u)
        : pitch === 0
          ? turnY(yaw * u)
          : Q.multiply(turnY(yaw * u), turnX(pitch * u));
      const omega = yaw === 0
        ? { x: pitchSpin, y: 0, z: 0 }
        : pitch === 0
          ? { x: 0, y: yawSpin, z: 0 }
          : V.add({ x: 0, y: yawSpin, z: 0 }, Q.rotateVector(turnY(yaw * u), { x: pitchSpin, y: 0, z: 0 }));
      const rotated = Q.rotateVector(rotation, pivot);
      const position = V.add(V.subtract(pivot, rotated), { x: shiftX * u, y: -targetDrop * u, z: shift * u });
      const linear = V.subtract({ x: shiftX, y: -targetDrop, z: shift }, V.cross(omega, rotated));
      let extraDrop = 0, extraSlope = 0;
      for (const leg of legs) {
        const hipOff = Q.rotateVector(rotation, leg.hip);
        const lever = leverAt(leg, u);
        const delta = V.subtract(V.add(position, hipOff), V.add(leg.ball, lever));
        const horiz2 = delta.x * delta.x + delta.z * delta.z;
        const limit = Math3.adjacentFloat64(leg.length, false);
        if (horiz2 >= limit * limit) return undefined;
        const maxH = Math.sqrt(limit * limit - horiz2);
        const excess = delta.y - maxH;
        if (excess <= extraDrop) continue;
        const vHip = V.subtract(V.add(linear, V.cross(omega, hipOff)),
          V.cross({ x: 0, y: pivots ? yawSpin : 0, z: 0 }, lever));
        extraSlope = vHip.y + (delta.x * vHip.x + delta.z * vHip.z) / maxH;
        extraDrop = excess;
      }
      return {
        frame: world({ position: { ...position, y: position.y - extraDrop }, rotation }),
        velocity: Q.rotateVector(root.rotation, V.scale({ ...linear, y: linear.y - extraSlope }, rate)),
        angularVelocity: Q.rotateVector(root.rotation, V.scale(omega, rate)),
      };
    }
    const legBoneNames: readonly Bone[] = [
      "leftUpperLeg",
      "leftLowerLeg",
      "leftFoot",
      "rightUpperLeg",
      "rightLowerLeg",
      "rightFoot",
    ];
    const legBoneSet = new Set<Bone>(legBoneNames);
    interface IPreparedLegKey {
      readonly u: number;
      readonly legJoints: readonly {
        readonly bone: Bone;
        readonly flexion: number;
        readonly abduction: number;
        readonly twist: number;
      }[];
    }

    function solveLegKey(u: number): IPreparedLegKey | undefined {
      const k = kinematics(u, 0);
      if (!k) return undefined;
      if (u === 0) {
        return {
          u: 0,
          legJoints: legBoneNames.map((bone) => {
            const j = enteredMap.get(bone);
            return {
              bone,
              flexion: j?.flexion ?? 0,
              abduction: j?.abduction ?? 0,
              twist: j?.twist ?? 0,
            };
          }),
        };
      }
      let pose: IAutoMoviePose = {
        skeleton: skeletonId!,
        root: null,
        joints: [...entered],
      };
      let resolved = resolve!(pose);
      for (let i = 0; i < 2; ++i) {
        const fitted = fits[i]!(k.frame, pose, resolved, goalAt(legs[i]!, u), "trunk");
        if (!fitted.success) return undefined;
        pose = fitted.value.pose;
        resolved = fitted.value.bones;
      }
      const byBone = new Map(pose.joints.map((j) => [j.bone, j]));
      return {
        u,
        legJoints: legBoneNames.map((bone) => {
          const j = byBone.get(bone);
          return {
            bone,
            flexion: j?.flexion ?? 0,
            abduction: j?.abduction ?? 0,
            twist: j?.twist ?? 0,
          };
        }),
      };
    }

    function interpolateLegs(
      a: IPreparedLegKey,
      b: IPreparedLegKey,
      alpha: number,
    ): IAutoMovieJointPose[] {
      return a.legJoints.map((ja, idx) => {
        const jb = b.legJoints[idx]!;
        return {
          bone: ja.bone,
          flexion: ja.flexion + (jb.flexion - ja.flexion) * alpha,
          abduction: ja.abduction + (jb.abduction - ja.abduction) * alpha,
          twist: ja.twist + (jb.twist - ja.twist) * alpha,
        };
      });
    }

    // M4 + M6: solve planted leg poses at decisive u keys during preparation
    // and adaptively refine spans where interpolated ankles drift > FILM_REFINEMENT.
    const k0 = solveLegKey(0);
    const kHalf = solveLegKey(0.5);
    const k1 = solveLegKey(1);
    if (!k0 || !kHalf || !k1)
      return motionFailure("motion.trunk", "range", "hips", "a planted inclination within leg travel",
        "The requested depth or shift exceeds the leg's flexion range.");

    let legKeys: IPreparedLegKey[] = [k0, kHalf, k1];
    const nonLegEntered = entered.filter((j) => !legBoneSet.has(j.bone));
    for (;;) {
      const next: IPreparedLegKey[] = [legKeys[0]!];
      let split = false;
      for (let i = 0; i + 1 < legKeys.length; ++i) {
        const a = legKeys[i]!;
        const b = legKeys[i + 1]!;
        const du = b.u - a.u;
        const uMid = a.u + 0.5 * du;
        const kMid = kinematics(uMid, 0);
        if (!kMid)
          return motionFailure("motion.trunk", "range", "hips", "a planted inclination within leg travel",
            `The requested depth or shift exceeds leg reach at progress ${uMid}.`);
        const interpJoints = interpolateLegs(a, b, 0.5);
        const resolved = resolve!({
          skeleton: skeletonId!,
          root: null,
          joints: [...nonLegEntered, ...interpJoints],
        });
        const toWorld = Rigid.preparePoint(kMid.frame);
        let maxDrift = 0;
        for (const leg of legs) {
          const footBone = resolved[Index[`${leg.side}Foot`]];
          if (!footBone) {
            maxDrift = Infinity;
            break;
          }
          const drift = V.distance(toWorld(footBone.worldPosition), goalAt(leg, uMid).point);
          if (drift > maxDrift) maxDrift = drift;
        }
        if (maxDrift > Film.FILM_REFINEMENT) {
          if (du <= 1 / 256)
            return motionFailure("motion.trunk", "range", "hips", "a continuous planted leg curve within film refinement",
              `Interpolated ankle drift ${maxDrift} m exceeds tolerance at progress ${uMid}.`);
          const solvedMid = solveLegKey(uMid);
          if (!solvedMid)
            return motionFailure("motion.trunk", "range", "hips", "a planted inclination within leg travel",
              `The requested depth or shift exceeds the leg's flexion range at progress ${uMid}.`);
          next.push(solvedMid);
          split = true;
        }
        next.push(b);
      }
      legKeys = next;
      if (!split) break;
    }

    function read(second: number, left: boolean) {
      const sample = track.read(second, left);
      let { value: u, rate } = weight.at(second, left);
      if (recoil !== undefined && second < full && (second > track.start || (second === track.start && !left))) {
        const t = (second - track.start) / rise;
        const denominator = 1 - t + ratio * t;
        const progress = ratio * t / denominator;
        u = progress * (2 - progress);
        rate = 2 * (1 - progress) * ratio / (denominator * denominator * rise);
      }
      if (u === 0) {
        return {
          joints: sample.joints,
          frame: root,
          velocity: { x: 0, y: 0, z: 0 },
          angularVelocity: { x: 0, y: 0, z: 0 },
        };
      }
      const k = kinematics(u, rate)!;
      // R: evaluate prepared piecewise leg curve only (zero IK solves at read time).
      const clampedU = Math.max(0, Math.min(1, u));
      let lo = 0;
      let hi = legKeys.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (legKeys[mid]!.u <= clampedU) lo = mid;
        else hi = mid;
      }
      const a = legKeys[lo]!;
      const b = legKeys[hi]!;
      const span = b.u - a.u;
      const alpha = span > 0 ? (clampedU - a.u) / span : 0;
      const merged = new Map(enteredMap);
      for (const j of sample.joints) merged.set(j.bone, j);
      for (const j of interpolateLegs(a, b, alpha)) merged.set(j.bone, j);
      return {
        joints: [...merged.values()].map((j) => ({
          bone: j.bone,
          flexion: j.flexion ?? 0,
          abduction: j.abduction ?? 0,
          twist: j.twist ?? 0,
        })),
        frame: k.frame,
        velocity: k.velocity,
        angularVelocity: k.angularVelocity,
      };
    }
    return { success: true, value: { ...track, read, directTurn: () => false } };
  }
  const hip = bones[Index.leftUpperLeg]?.worldPosition;
  const shin = bones[Index.leftLowerLeg]?.worldPosition;
  const foot = bones[Index.leftFoot]?.worldPosition;
  if (!hip || !shin || !foot) return stance();
  const thigh: number = hip.y - shin.y, calf: number = shin.y - foot.y;
  const height: number = thigh + calf;
  if (!(thigh > 0 && calf > 0 && Math.abs(shift) < height && Number.isFinite(height))) return stance();
  const lean: number = Math.asin(shift / height) / Q.DEG2RAD;
  const sides = ["left", "right"] as const;
  function flexion(bone: Bone) {
    const item = rig.skeleton?.bones.find((b) => b.bone === bone);
    return (item?.constraint ?? (rig.human ? AutoMovieHumanDefaultHumanoidRom[bone] : null))?.flexion;
  }
  function fits(bone: Bone, degrees: number): boolean {
    const range = flexion(bone);
    return !!range && degrees >= range.min && degrees <= range.max;
  }
  if (drop > 0) {
    // Solve the planted two-link triangle. Factoring H² - h² preserves
    // shallow drops. The vertical solution is the least rearward one
    // until an ankle reaches its dorsiflexion limit (ICrouch.back).
    const h = height - drop;
    const sinHalf = Math.sqrt(drop * (height + h) / (4 * thigh * calf));
    if (!(h > 0 && sinHalf <= 1))
      return motionFailure("motion.trunk", "range", drop, "a reachable hip drop",
        "The legs cannot fold to the requested height.");
    const angle = 2 * Math.asin(sinHalf);
    knee = angle / Q.DEG2RAD;
    ankle = Math.atan2(thigh * Math.sin(angle), calf + thigh * Math.cos(angle)) / Q.DEG2RAD;
    const limit = Math.min(flexion("leftFoot")?.max ?? NaN, flexion("rightFoot")?.max ?? NaN);
    if (ankle > limit) {
      ankle = limit;
      const projection = h - calf * Math.cos(limit * Q.DEG2RAD);
      knee = ankle + Math.acos(projection / thigh) / Q.DEG2RAD;
    }
  }
  // Allow anatomical left-right and vertical alignment offsets whose worst-case
  // rotation displacement stays within film refinement (2 * delta <= FILM_REFINEMENT).
  const aligned = (a: number, b: number): boolean =>
    Math.abs(a - b) <= Film.FILM_REFINEMENT / 2;
  // Choose the shank inclination that puts the hip over the ankle at
  // maximum flexion. This is the argument of calf + thigh exp(i knee).
  // The metatarsal pivot takes only the angle beyond dorsiflexion.
  const shank = raised ? Math.atan2(thigh * Math.sin(knee * Q.DEG2RAD),
    calf + thigh * Math.cos(knee * Q.DEG2RAD)) / Q.DEG2RAD : ankle;
  const toe = bones[Index.leftToes]?.worldPosition;
  const lever = raised && toe ? V.subtract(toe, foot) : undefined;
  if (raised && (!lever || !(lever.z > 0 && shank > ankle))) return stance();
  // Join flat-foot and full dorsiflexion with a tangent quadratic.
  // The largest symmetric interval contained in the stroke keeps both
  // endpoint angles and removes the velocity jump at heel release.
  const blend = raised ? Math.min(ankle, shank - ankle) : 0;
  for (const side of sides) {
    const a = bones[Index[`${side}UpperLeg`]]?.worldPosition;
    const b = bones[Index[`${side}LowerLeg`]]?.worldPosition;
    const c = bones[Index[`${side}Foot`]]?.worldPosition;
    if (!a || !b || !c || a.y !== hip.y || b.y !== shin.y || c.y !== foot.y ||
        !aligned(a.x, b.x) || !aligned(a.x, c.x) || !aligned(a.z, hip.z) ||
        !aligned(a.z, b.z) || !aligned(a.z, c.z)) return stance();
    if (lever) {
      const joint = bones[Index[`${side}Toes`]]?.worldPosition;
      if (!joint || !aligned(joint.y - c.y, lever.y) || !aligned(joint.z - c.z, lever.z) ||
          !fits(`${side}Toes`, shank - ankle)) return stance();
    }
    if (!fits(`${side}UpperLeg`, pitch + knee - shank - lean) ||
        !fits(`${side}LowerLeg`, knee) || !fits(`${side}Foot`, ankle + lean))
      return motionFailure("motion.trunk", "range", side, "a planted inclination within leg travel",
        "The requested depth or shift exceeds the leg's flexion range.");
  }
  const weight = poseCurve(track.times.map((second) => ({
    second, value: second >= full && second <= release ? 1 : 0,
  })), Sampling.prepareMinimumJerk());
  const rise = full - track.start;
  const ratio = recoil === undefined ? 1 : recoil * rise / (2 * Math.abs(pitch));
  if (!(ratio > 0 && Number.isFinite(ratio) &&
      Number.isFinite((weight.speed + (recoil ?? 0)) * (height + Math.abs(pitch) + knee))))
    return motionFailure("motion.trunk", "range", pitch, "a representable posture rate", "The ramps are too short.");
  const turn = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const compose = Rigid.prepareCompose(root);
  const pivot: Vector = { x: 0, y: hip.y, z: hip.z };
  function read(second: number, left: boolean) {
    const sample = track.read(second, left);
    let { value: u, rate } = weight.at(second, left);
    if (recoil !== undefined && second < full && (second > track.start || (second === track.start && !left))) {
      // Constant braking on a rational clock, as for the striking hand.
      // The left limit stays at rest. The right derivative is recoil.
      const t = (second - track.start) / rise;
      const denominator = 1 - t + ratio * t;
      const progress = ratio * t / denominator;
      u = progress * (2 - progress);
      rate = 2 * (1 - progress) * ratio / (denominator * denominator * rise);
    }
    const rotation = turn(pitch * u);
    const tilted: Vector = Q.rotateVector(rotation, pivot);
    const leg = plantedLeg(thigh, calf, knee, shank, shift, u);
    const { tilt, dy, dz, ds: s } = leg;
    const position = V.add(V.subtract(pivot, tilted), { x: 0, y: dy, z: dz });
    const spin = pitch * Q.DEG2RAD;
    let { vy, vz } = leg;
    const excess = shank * u - ankle;
    const share = blend > 0 ? Math.min(1, Math.max(0, (excess + blend) / (2 * blend))) : Number(excess > 0);
    const heel = share === 1 ? excess : blend * share * share;
    if (lever && heel > 0) {
      const rotated = Q.rotateVector(turn(heel), lever);
      position.y += lever.y - rotated.y;
      position.z += lever.z - rotated.z;
      vy += share * s * rotated.z;
      vz -= share * s * rotated.y;
    }
    if (lever) for (const side of sides)
      sample.joints.push({ bone: `${side}Toes`, flexion: heel, abduction: 0, twist: 0 });
    for (const side of sides) sample.joints.push(
      { bone: `${side}UpperLeg`, flexion: (pitch + knee - shank) * u - tilt, abduction: 0, twist: 0 },
      { bone: `${side}LowerLeg`, flexion: knee * u, abduction: 0, twist: 0 },
      { bone: `${side}Foot`, flexion: shank * u - heel + tilt, abduction: 0, twist: 0 },
    );
    return { joints: sample.joints, frame: compose({ position, rotation }),
      velocity: Q.rotateVector(root.rotation, { x: 0, y: rate * (vy + spin * tilted.z), z: rate * (vz - spin * tilted.y) }),
      angularVelocity: Q.rotateVector(root.rotation, { x: rate * spin, y: 0, z: 0 }) };
  }
  // The translated pivot is not a direct root rotation for group bounds.
  return { success: true, value: { ...track, read, directTurn: () => false } };
}
