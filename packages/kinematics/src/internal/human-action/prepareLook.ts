import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose as Joint,
  IAutoMovieMotionPhasesSpan,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import type { prepareGazeDwell } from "./prepareGazeDwell";
import type { poseKeys } from "./poseKeys";
import { resolveFrame } from "./resolveFrame";

type Keys = Omit<NonNullable<ReturnType<typeof poseKeys>>, "jointRates">;
type Result = IAutoMovieResult<Keys & { fixation?: readonly [number, number] }, IAutoMovieCompilerFinding, null>;
type Axis = "flexion" | "abduction" | "twist";

/**
 * Bind the gaze clocks and the cervical chain.
 *
 * Ported from 2765abcd37, motions/src/internal/gaze/prepareHumanLookAt,
 * prepareHumanLookTilt, prepareHumanGazeAim and prepareSplitHumanGaze.
 * The eye rays originate on the turned head, so they converge independently.
 */
export function prepareLook(
  part: Extract<IHumanAction.Part, { type: "lookAt" | "lookTilt" }>,
  times: ReadonlyMap<string, number>, performer: string, root: Frame,
  entered: readonly Joint[], rig: IRig, tracks: readonly { keys: Keys; stop: number }[],
  station?: (id: string, site?: string) => Frame | undefined,
  observe?: (id: string, site: string) => ((second: number, left: boolean) => Frame) | undefined,
  publish?: (name: string, second: number) => void,
  dwell?: prepareGazeDwell.IOverlay,
): Result {
  const { rise, fall, peak = 1 } = part.props;
  let start = times.get(part.props.start) ?? NaN;
  const end = times.get(part.props.end) ?? NaN;
  const span = end - start;
  const fail = (kind: string, reason: string): Result => motionFailure("motion.look", kind, part.type,
    "a measured gaze chain and an ordered influence window", reason);
  function length(value: number | IAutoMovieMotionPhasesSpan | undefined): number | undefined {
    return typeof value === "object" ? (times.get(value.end) ?? NaN) - (times.get(value.start) ?? NaN) : value;
  }
  const up = length(rise), down = length(fall);
  if (!(span > 0 && Number.isFinite(span) && (up ?? 0) >= 0 && (down ?? 0) >= 0 &&
      Number.isFinite((up ?? 0) + (down ?? 0)))) return fail("timing", "Invalid gaze interval or ramp.");
  if (typeof peak !== "number" || !(peak >= 0 && peak <= 1))
    return fail("parameter", "The gaze needs a resolved peak between zero and one.");
  const maximum: number = peak;
  const skeleton = rig.skeleton;
  if (!skeleton) return fail("reference", "Missing skeleton.");
  const limits = new Map(skeleton.bones.map(({ bone, constraint }) =>
    [bone, Rom.readJointRomConstraint(bone, constraint)]));
  function clamp(bone: Bone, axis: Axis, value: number): number {
    const range = limits.get(bone)?.[axis];
    return range ? Math.min(range.max, Math.max(range.min, value)) : 0;
  }
  const initial = new Map(entered.map((joint) => [joint.bone, joint]));
  const quietStart = part.type === "lookAt" && part.props.quiet ? times.get("start") : undefined;
  const previous = tracks.filter(({ keys, stop }) => keys.start < end && stop >= (quietStart ?? start));
  function beneath(t: number, left: boolean) {
    if (dwell?.beneath) {
      const base = dwell.beneath(t, left);
      return { placed: base.root, joints: new Map(base.joints.map((joint) => [joint.bone, joint])) };
    }
    let placed = root;
    const joints = new Map(initial);
    for (const { keys, stop } of previous) {
      if (t < keys.start) continue;
      const sample = keys.read(Math.min(stop, t), left);
      if (sample.frame) placed = sample.frame;
      for (const joint of sample.joints) joints.set(joint.bone, joint);
    }
    return { placed, joints };
  }
  const knots = new Set([start, end]);
  const { share } = Sampling.prepareMinimumJerk();
  let fixation: readonly [number, number] | undefined;
  function envelope(own: number, lag: number, eyes: boolean) {
    const until = dwell?.spanEnd ?? end;
    const from = Math.min(until, (dwell?.spanStart ?? start) + lag);
    const a = eyes ? Math.min(up ?? own, own) : up === undefined ? own : Math.max(0, up - lag);
    const b = eyes ? Math.min(down ?? own, own) : down ?? own;
    const scale = a + b > until - from ? (until - from) / (a + b) : 1;
    const full = from + scale * a, leave = until - scale * b;
    if (eyes && part.type === "lookAt" && part.props.arrival && !part.props.quiet)
      publish?.(part.props.arrival, full);
    if (eyes && dwell) fixation = [Math.max(full, start), Math.min(leave, end)];
    for (const time of [from, full, leave]) if (time >= start && time <= end) knots.add(time);
    return (t: number): number => t < from || from === until ? 0 :
      maximum * (t < full ? share((t - from) / (full - from)) :
        t > leave ? share((until - t) / (until - leave)) : 1);
  }
  const finish = (read: Keys["read"]): Result => ({ success: true, value: {
    ...(fixation ? { fixation } : {}),
    start, end, times: [...knots].sort((a, b) => a - b), relative: true, neutral: true,
    speed: 0, spin: 0, rates: new Map(), directTurn: () => false, read,
  } });
  if (!limits.has("head")) return fail("reference", "Missing head.");
  if (part.type === "lookTilt") {
    const { roll, yaw = 0, toward } = part.props;
    if (typeof roll !== "number" || typeof yaw !== "number" || !Number.isFinite(Math.hypot(roll, yaw)))
      return fail("service", "Tilt requires resolved roll and yaw angles.");
    if (!limits.has("neck")) return fail("reference", "Tilt requires a neck and head.");
    const weight = envelope(span / 10, 0, false);
    // prepareHumanHeadShare divides the clinical angles equally. Left
    // lateral flexion is negative about +Z, while left yaw is positive.
    const half = toward === "right" ? -0.5 : 0.5;
    return finish((t, left) => {
      const { joints } = beneath(t, left);
      const w = half * weight(t);
      return { frame: null, joints: (["neck", "head"] as const).map((bone) => {
        const old = joints.get(bone);
        return { bone, flexion: old?.flexion ?? 0,
          abduction: clamp(bone, "abduction", (old?.abduction ?? 0) - w * roll),
          twist: clamp(bone, "twist", (old?.twist ?? 0) + w * yaw) };
      }) };
    });
  }
  const { target, recruit = "auto", cue, field, delay, quiet, hanging } = part.props;
  if (delay !== undefined && !(typeof delay === "number" && Number.isFinite(delay) && delay >= 0))
    return fail("service", "A delayed look requires a measured reaction interval.");
  const arrival = quiet && part.props.arrival ? times.get(part.props.arrival) : undefined;
  if (quiet && (arrival === undefined || quietStart === undefined))
    return fail("timing", "The quiet-eye anticipation interval is missing.");
  const openingTime = arrival ?? start;
  if (!limits.has("hips") || !limits.has("leftEye") || !limits.has("rightEye"))
    return fail("reference", "Gaze requires the pelvis and both eyes.");
  const chain = new Set<Bone>();
  for (const eye of ["leftEye", "rightEye"] as const)
    for (let bone: Bone | null = eye; bone && !chain.has(bone); bone = rig.parents.get(bone) ?? null)
      chain.add(bone);
  if (!chain.has("head") || !chain.has("hips")) return fail("reference", "Eyes must descend from the head and hips.");
  const resolve = K.prepareResolvePose({ id: skeleton.id, bones: skeleton.bones.filter((b) => chain.has(b.bone)) },
    AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  function pose(joints: ReadonlyMap<Bone, Joint>) {
    return K.indexResolvedBones(resolve({ skeleton: skeleton!.id, root: null,
      joints: [...joints.values()].filter((joint) => chain.has(joint.bone)) }));
  }
  const opening = beneath(openingTime, false);
  const bones = pose(opening.joints);
  const partner = target.type === "site" && !target.along && target.entity && (dwell || target.entity !== performer)
    ? observe?.(target.entity, target.site) : undefined;
  const live = part.props.track === "frozen" || !partner ? undefined :
    (second: number, left: boolean) => partner(Math.max(0, second - (delay ?? 0)), left);
  const final = target.type === "site" && target.entity
    ? dwell?.finalObserve?.(target.entity, target.site) : undefined;
  const frame = resolveFrame({ id: performer, root: opening.placed, bones, frames: [] }, target, (id, site) => {
    const value = live ? live(openingTime, false) : partner ? partner(openingTime, false) : station?.(id, site);
    return value ? { success: true, value } : motionFailure("motion.look", "service", site ?? id,
      "a bound target frame", "Gaze cannot locate the requested carrier.");
  }, new Map([[performer, rig]]));
  if (!frame.success) return frame;
  const point = frame.value.position;
  const local = Rigid.prepareLocalPoint(opening.placed)(point);
  const eyes = V.scale(V.add(bones[Index.leftEye]!.worldPosition, bones[Index.rightEye]!.worldPosition), 0.5);
  const delta = Q.rotateVector(Q.inverse(bones[Index.hips]!.worldRotation), V.subtract(local, eyes));
  const distance: number = V.length(delta);
  if (!(distance > 0 && Number.isFinite(distance))) return fail("range", "Missing gaze direction.");
  const pitchOf = (v: Vector): number => Math.atan2(-v.y, Math.hypot(v.x, v.z)) / Q.DEG2RAD;
  const yaw = V.heading(delta), pitch = pitchOf(delta);
  if (field !== undefined && !(field > 0 && field <= 180))
    return motionFailure("motion.look", "range", field, "a field in (0, 180] degrees",
      "The gaze field is invalid.", ["props", "field"]);
  if (field !== undefined && Math.abs(yaw) > field)
    return motionFailure("motion.look", "range", yaw, "a target inside the opening gaze field",
      "The opening bearing is outside the gaze field.", ["props", "target"]);
  // 2765abcd37 HUMAN_GAZE_EYES, HUMAN_GAZE_HEAD and HUMAN_GAZE_TRUNK.
  const eyeExcursion = 15;
  const beyond = (angle: number): number => Math.sign(angle) * Math.max(0, Math.abs(angle) - eyeExcursion);
  function split(yaw: number, pitch: number) {
    const headYaw = Math.min(60, Math.max(-60, beyond(yaw)));
    const headPitch = Math.min(40, Math.max(-30, beyond(pitch)));
    const turn = recruit === "eyes" || recruit === "head" ? 0 : Math.min(40, Math.max(-40, beyond(yaw) - headYaw));
    return { yaw, headYaw, headPitch, turn };
  }
  const initialAim = split(yaw, pitch);
  const { headYaw, headPitch, turn } = initialAim;
  const canTurn = turn || (live && recruit !== "eyes" && recruit !== "head");
  if (canTurn && hanging?.length) return fail("service", "A hanging arm requires a swing and clearance fit.");
  if (canTurn && (!chain.has("chest") || !chain.has("spine"))) return fail("reference", "Missing spinal joints.");
  // Bahill et al. 1975, Zangemeister and Stark 1982. Turn durations and
  // cue lead retain master HUMAN_GAZE_TIMING and prepareHumanGazeShift.
  const lag = cue ? 0.0325 : 0;
  const saccadeTime = (degrees: number): number => 0.021 + 0.0022 * Math.min(30, degrees);
  const duration = saccadeTime(Math.hypot(yaw, pitch));
  if (quiet && arrival !== undefined && quietStart !== undefined) {
    start = arrival - Math.min(up ?? duration, duration);
    const decisive = times.get(quiet.decisive);
    if (start < quietStart || decisive === undefined || end - Math.min(down ?? duration, duration) < decisive)
      return fail("timing", "The eye movement and fixation must fit inside the act.");
    knots.add(start).add(arrival);
  }
  // A conversational aside keeps the pursued head pose. Only the eyes
  // leave the target, within the same eye-only range as an ordinary look.
  const aside = dwell?.aside;
  const excursion = aside ? Math.min(span / 2, saccadeTime(eyeExcursion)) : 0;
  if (aside) knots.add(start + excursion).add(end - excursion);
  const saccade = envelope(duration, 0, true);
  const head = envelope(0.15 + 0.004 * Math.hypot(headYaw, headPitch), lag, false);
  const trunk = envelope(0.15 + 0.004 * Math.abs(turn), lag, false);
  return finish((t, left) => {
    const { placed, joints } = beneath(t, left);
    // The opening eccentricity sets the clocks. A moving target changes
    // direction without restarting the saccade or the cervical response.
    const weight = saccade(t);
    const moving = live && t !== start && (weight || head(t) || trunk(t)) ? live(t, left) : undefined;
    const goal = Rigid.prepareLocalPoint(placed)(moving?.position ?? point);
    let aim = initialAim;
    if ((moving || dwell?.beneath) && recruit !== "eyes") {
      const base = pose(joints);
      const origin = V.scale(V.add(base[Index.leftEye]!.worldPosition, base[Index.rightEye]!.worldPosition), 0.5);
      const ray = Q.rotateVector(Q.inverse(base[Index.hips]!.worldRotation), V.subtract(goal, origin));
      aim = split(V.heading(ray), pitchOf(ray));
    }
    const { yaw, headYaw, headPitch, turn } = aim;
    const elevation = headPitch * Q.DEG2RAD;
    const output: Bone[] = [];
    function write(bone: Bone, flexion: number, twist: number, weight: number): void {
      const old = joints.get(bone);
      const blend = (axis: Axis, target: number): number => {
        const prior = old?.[axis] ?? 0;
        return prior + (clamp(bone, axis, target) - prior) * weight;
      };
      joints.set(bone, { bone, flexion: blend("flexion", flexion), abduction: blend("abduction", 0),
        twist: blend("twist", twist) });
      output.push(bone);
    }
    if (recruit !== "eyes") {
      const rotation = turn * trunk(t);
      if (canTurn) for (const bone of ["spine", "chest"] as const) {
        const old = joints.get(bone);
        joints.set(bone, { bone, flexion: old?.flexion ?? 0, abduction: old?.abduction ?? 0,
          twist: clamp(bone, "twist", (old?.twist ?? 0) + rotation * (bone === "spine" ? 0.4 : 0.6)) });
        output.push(bone);
      }
      const neutral = new Map(joints);
      neutral.delete("neck");
      neutral.delete("head");
      const rest = pose(neutral);
      const azimuth = (headYaw + rotation) * Q.DEG2RAD;
      const facing = Q.rotateVector(Q.multiply(Q.inverse(rest[Index.head]!.worldRotation), rest[Index.hips]!.worldRotation),
        { x: Math.cos(elevation) * Math.sin(azimuth), y: -Math.sin(elevation), z: Math.cos(elevation) * Math.cos(azimuth) });
      // Core prepareGazeChainJoints gives the head its legal share first.
      const x = pitchOf(facing), y = V.heading(facing), w = head(t);
      const a = clamp("head", "flexion", x), b = clamp("head", "twist", y);
      if (chain.has("neck")) write("neck", x - a, y - b, w);
      write("head", a, b, w);
    }
    const aimed = pose(joints);
    const inverse = Q.inverse(aimed[Index.head]!.worldRotation);
    const eyePoint = final ? Rigid.prepareLocalPoint(placed)(final(t, left).position) : goal;
    const offset = aside && excursion > 0
      ? eyeExcursion * share(Math.min(1, Math.max(0, Math.min(t - start, end - t) / excursion))) : 0;
    const side = aside === "left" ? offset : aside === "right" ? -offset :
      aside === "diagonalLeft" ? offset * Math.SQRT1_2 : aside === "diagonalRight" ? -offset * Math.SQRT1_2 : 0;
    const drop = aside === "up" ? -offset : aside === "down" ? offset :
      aside === "diagonalLeft" || aside === "diagonalRight" ? offset * Math.SQRT1_2 : 0;
    for (const eye of ["leftEye", "rightEye"] as const) {
      const ray = Q.rotateVector(inverse, V.subtract(eyePoint, aimed[Index[eye]]!.worldPosition));
      const seen = V.heading(ray);
      const turn = Math.abs(seen) > 90 && seen * yaw < 0 ? seen - 360 * Math.sign(seen) : seen;
      write(eye, pitchOf(ray) + drop, turn + side, weight);
    }
    return { frame: null, joints: output.map((bone) => {
      const joint = joints.get(bone)!;
      return { bone, flexion: joint.flexion ?? 0, abduction: joint.abduction ?? 0, twist: joint.twist ?? 0 };
    }) };
  });
}
