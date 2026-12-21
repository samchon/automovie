import {
  AutoMovieGeometryBoneIndex as Index,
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
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { poseCurve } from "./poseCurve";
import type { poseKeys } from "./poseKeys";

type Keys = NonNullable<ReturnType<typeof poseKeys>>;

/** Rotate about the hip line and translate by the change of a planted leg's vertical and forward projections. */
export function prepareTrunkPivot(
  track: Keys, root: Frame, entered: readonly IAutoMovieJointPose[], rig: IRig,
  full: number, release: number, pitch: number, shift: number, knee: number, ankle: number, drop: number,
  recoil?: number,
): IAutoMovieResult<Keys, IAutoMovieCompilerFinding, null> {
  const bones = rig.skeleton && rig.resolve?.({ skeleton: rig.skeleton.id, root: null, joints: [...entered] });
  const stance = () => motionFailure("motion.trunk", "base", "hips", "parallel straight planted legs",
    "This posture needs an independent fit of each leg.");
  if (!bones || entered.some((j) => (/Leg|Foot/.test(j.bone) || j.bone === "hips") &&
      (j.flexion || j.abduction || j.twist))) return stance();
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
  // The composed bind translation can round a vertical link one adjacent
  // float to either side of its parent (notably the lateral hip offset).
  const aligned = (a: number, b: number): boolean =>
    a === b || (Number.isFinite(a) && Number.isFinite(b) && Math3.adjacentFloat64(a, b > a) === b);
  for (const side of sides) {
    const a = bones[Index[`${side}UpperLeg`]]?.worldPosition;
    const b = bones[Index[`${side}LowerLeg`]]?.worldPosition;
    const c = bones[Index[`${side}Foot`]]?.worldPosition;
    if (!a || !b || !c || a.y !== hip.y || b.y !== shin.y || c.y !== foot.y ||
        !aligned(a.x, b.x) || !aligned(a.x, c.x) || !aligned(a.z, hip.z) ||
        !aligned(a.z, b.z) || !aligned(a.z, c.z)) return stance();
    if (!fits(`${side}UpperLeg`, pitch + knee - ankle - lean) ||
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
    const t: number = (knee - ankle) * Q.DEG2RAD, s: number = ankle * Q.DEG2RAD;
    // Flat heels, as in 2765abcd37 prepareHumanTrunkPoseKneeAngles.ts.
    // For a pure shift the extended leg is a single bar of length height.
    const z = shift * u;
    const h: number = Math.sqrt((height - z) * (height + z));
    const tilt = shift ? Math.asin(z / height) / Q.DEG2RAD : 0;
    const dy = shift ? h - height : thigh * (Math.cos(t * u) - 1) + calf * (Math.cos(s * u) - 1);
    const dz = shift ? z : calf * Math.sin(s * u) - thigh * Math.sin(t * u);
    const position = V.add(V.subtract(pivot, tilted), { x: 0, y: dy, z: dz });
    const spin = pitch * Q.DEG2RAD;
    const vy = shift ? -z * shift / h : -thigh * t * Math.sin(t * u) - calf * s * Math.sin(s * u);
    const vz = shift ? shift : calf * s * Math.cos(s * u) - thigh * t * Math.cos(t * u);
    for (const side of sides) sample.joints.push(
      { bone: `${side}UpperLeg`, flexion: (pitch + knee - ankle) * u - tilt, abduction: 0, twist: 0 },
      { bone: `${side}LowerLeg`, flexion: knee * u, abduction: 0, twist: 0 },
      { bone: `${side}Foot`, flexion: ankle * u + tilt, abduction: 0, twist: 0 },
    );
    return { joints: sample.joints, frame: compose({ position, rotation }),
      velocity: Q.rotateVector(root.rotation, { x: 0, y: rate * (vy + spin * tilted.z), z: rate * (vz - spin * tilted.y) }),
      angularVelocity: Q.rotateVector(root.rotation, { x: rate * spin, y: 0, z: 0 }) };
  }
  // The translated pivot is not a direct root rotation for group bounds.
  return { success: true, value: { ...track, read, directTurn: () => false } };
}
