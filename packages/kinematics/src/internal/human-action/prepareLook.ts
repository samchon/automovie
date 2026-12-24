import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryHumanoidRomOperations as HumanoidRom,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionPhasesSpan,
  IAutoMovieResult,
  IAutoMovieJointPose as Joint,
  IAutoMovieJointSumLimit as SumLimit,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import { motionFailure } from "../motion/motionFailure";
import type { motionFinding } from "../motion/motionFinding";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import type { poseKeys } from "./poseKeys";
import { resolveFrame } from "./resolveFrame";
import { splitAngle } from "./splitAngle";

type Keys = Omit<NonNullable<ReturnType<typeof poseKeys>>, "jointRates">;
type Result = IAutoMovieResult<Keys & {
  fixation?: readonly [number, number];
}, IAutoMovieCompilerFinding, null>;
interface IGazeOverlay {
  readonly spanStart?: number;
  readonly spanEnd?: number;
  readonly beneath?: (
    second: number,
    left: boolean,
  ) => { root: Frame; joints: readonly Joint[] };
  readonly finalObserve?: (
    id: string,
    site: string,
  ) => ((
    second: number,
    left: boolean,
  ) => Frame) | undefined;
  readonly aside?: "left" | "right" | "up" | "down" | "diagonalLeft" | "diagonalRight";
  readonly pass?: "head" | "final";
}
type Axis = "flexion" | "abduction" | "twist";
interface INumericJoint {
  bone: Bone;
  flexion: number;
  abduction: number;
  twist: number;
}

interface IPreparedKey {
  readonly time: number;
  readonly left: INumericJoint[];
  readonly right: INumericJoint[];
}

// Guitton & Volle (1987) / Stahl (1999): eyes-only neutral oculomotor range (~15 deg) before head recruitment.
const EYE_EXCURSION_DEGREES = 15;
// Zangemeister & Stark (1982): cued gaze-head initiation latency (32.5 ms) and head/trunk duration scaling.
const CUE_LEAD_SECONDS = 0.0325;
const TURN_BASE_SECONDS = 0.15;
const TURN_SECONDS_PER_DEGREE = 0.004;
// Bahill, Clark & Stark (1975): human saccade main sequence duration law (21 ms + 2.2 ms/deg up to 30 deg).
const SACCADE_BASE_SECONDS = 0.021;
const SACCADE_SECONDS_PER_DEGREE = 0.0022;
const SACCADE_SATURATION_DEGREES = 30;
// Panjabi et al. (1994): lumbar-to-thoracic axial rotation split during trunk turning.
const SPINE_TWIST_SHARE = 0.4;
// The range of a joint that does not turn.
const STILL = { min: 0, max: 0 };
// Default tilt ramp fraction when no explicit rise/fall duration is authored.
const DEFAULT_TILT_RAMP_FRACTION = 0.1;
const MIN_SUBDIVISION_SPAN = 1e-4;
// The turn by which a line of sight misses a place a metre away by what film resolves.
const SIGHT_DEGREES: number = Math.atan(Film.FILM_REFINEMENT) / Q.DEG2RAD;
// The share of a span at which its line is checked. In the middle a ramp that is
// as slow at its end as at its start lies on its line however far it leaves it elsewhere.
const CHECKED: number = (3 - Math.sqrt(5)) / 2;

/**
 * Prepare gaze clocks and cervical/trunk/eye key tables once during preparation.
 *
 * Readers interpolate only the prepared key table with zero read-time beneath()
 * traversal, partner observation, or chain FK evaluation.
 */
export function prepareLook(
  part: Extract<IHumanAction.Part, { type: "lookAt" | "lookTilt" }>,
  times: ReadonlyMap<string, number>, performer: string, root: Frame,
  entered: readonly Joint[], rig: IRig, tracks: readonly { keys: Keys; stop: number }[],
  station?: (id: string, site?: string) => Frame | undefined,
  observe?: (
    id: string,
    site: string,
  ) => ((
    second: number,
    left: boolean,
  ) => Frame) | undefined,
  publish?: (name: string, second: number) => void,
  dwell?: IGazeOverlay,
): Result {
  const { rise, fall, peak = 1 } = part.props;
  const rawStart = times.get(part.props.start);
  const rawEnd = times.get(part.props.end);
  const fail = (
    kind: string,
    reason: string,
    detail?: motionFinding.IDetail,
  ): Result =>
    motionFailure(
      "motion.look",
      kind,
      part.type,
      "a measured gaze chain and an ordered influence window",
      reason,
      undefined,
      detail,
    );
  function length(
    value: number | IAutoMovieMotionPhasesSpan | undefined,
  ): number | undefined {
    if (value === undefined) return undefined;
    if (typeof value === "number") return value;
    const s = times.get(value.start);
    const e = times.get(value.end);
    return s !== undefined && e !== undefined ? e - s : undefined;
  }
  const up = length(rise);
  const down = length(fall);
  if (rawStart === undefined || rawEnd === undefined)
    return fail("timing", "Invalid gaze interval or ramp.");
  let start: number = rawStart;
  const end: number = rawEnd;
  const span = end - start;
  if (span <= 0 || (rise !== undefined && (up === undefined || up < 0))
      || (fall !== undefined && (down === undefined || down < 0)))
    return fail("timing", "Invalid gaze interval or ramp.");
  if (typeof peak !== "number" || peak < 0 || peak > 1)
    return fail("parameter", "The gaze needs a resolved peak between zero and one.");
  const maximum: number = peak;
  const skeleton = rig.skeleton;
  if (!skeleton) return fail("reference", "Missing skeleton.");
  const limits = new Map<Bone, ReturnType<typeof Rom.readJointRomConstraint>>();
  for (let i = 0; i < skeleton.bones.length; ++i) {
    const entry = skeleton.bones[i]!;
    limits.set(
      entry.bone,
      Rom.readJointRomConstraint(entry.bone, entry.constraint),
    );
  }
  function clamp(bone: Bone, axis: Axis, value: number): number {
    const range = limits.get(bone)?.[axis];
    return range ? Math.min(range.max, Math.max(range.min, value)) : 0;
  }
  const initial = new Map<Bone, Joint>();
  for (let i = 0; i < entered.length; ++i) {
    const joint = entered[i]!;
    initial.set(joint.bone, joint);
  }
  const quietStart = part.type === "lookAt" && part.props.quiet
    ? times.get("start")
    : undefined;
  const previous = tracks.filter(
    ({ keys, stop }) => keys.start < end && stop >= (quietStart ?? start),
  );
  function beneath(t: number, left: boolean) {
    if (dwell?.beneath) {
      const base = dwell.beneath(t, left);
      const joints = new Map<Bone, Joint>();
      for (let i = 0; i < base.joints.length; ++i) {
        const joint = base.joints[i]!;
        joints.set(joint.bone, joint);
      }
      return { placed: base.root, joints };
    }
    let placed = root;
    const joints = new Map(initial);
    for (let i = 0; i < previous.length; ++i) {
      const { keys, stop } = previous[i]!;
      if (t < keys.start) continue;
      const sample = keys.read(Math.min(stop, t), left);
      if (sample.frame) placed = sample.frame;
      for (let j = 0; j < sample.joints.length; ++j) {
        const joint = sample.joints[j]!;
        joints.set(joint.bone, joint);
      }
    }
    return { placed, joints };
  }
  const knots = new Set([start, end]);
  for (const { keys, stop } of previous) {
    for (const kt of keys.times) if (kt > start && kt < end) knots.add(kt);
    if (stop > start && stop < end) knots.add(stop);
  }
  const { share } = Sampling.prepareMinimumJerk();
  let fixation: readonly [number, number] | undefined;
  function envelope(own: number, lag: number, eyes: boolean) {
    const until = dwell?.spanEnd ?? end;
    const from = Math.min(until, (dwell?.spanStart ?? start) + lag);
    const a = eyes
      ? Math.min(up ?? own, own)
      : up === undefined
        ? own
        : Math.max(0, up - lag);
    const b = eyes ? Math.min(down ?? own, own) : (down ?? own);
    const scale = a + b > until - from ? (until - from) / (a + b) : 1;
    const full = from + scale * a, leave = until - scale * b;
    if (
      eyes &&
      part.type === "lookAt" &&
      part.props.arrival &&
      !part.props.quiet
    )
      publish?.(part.props.arrival, full);
    if (eyes && dwell) fixation = [Math.max(full, start), Math.min(leave, end)];
    for (const time of [from, full, leave])
      if (time >= start && time <= end) knots.add(time);
    return (t: number): number => t < from || from === until ? 0 :
      maximum * (t < full ? share((t - from) / (full - from)) :
        t > leave ? share((until - t) / (until - leave)) : 1);
  }
  if (!limits.has("head")) return fail("reference", "Missing head.");
  if (part.type === "lookTilt") {
    const { roll, yaw = 0, toward } = part.props;
    if (typeof roll !== "number" || typeof yaw !== "number")
      return fail("service", "Tilt requires resolved roll and yaw angles.");
    if (!limits.has("neck"))
      return fail("reference", "Tilt requires a neck and head.");
    const weight = envelope(span * DEFAULT_TILT_RAMP_FRACTION, 0, false);
    // Divide clinical lateral flexion and yaw equally across neck and head.
    // Left lateral flexion is negative about +Z, while left yaw is positive.
    const half = toward === "right" ? -0.5 : 0.5;
    const table = prepareKeyTable(
      [...knots],
      (t, left) => {
        const { joints } = beneath(t, left);
        const w = half * weight(t);
        const oldNeck = joints.get("neck");
        const oldHead = joints.get("head");
        return {
          success: true,
          value: [
            {
              bone: "neck",
              flexion: oldNeck?.flexion ?? 0,
              abduction: clamp(
                "neck",
                "abduction",
                (oldNeck?.abduction ?? 0) - w * roll,
              ),
              twist: clamp("neck", "twist", (oldNeck?.twist ?? 0) + w * yaw),
            },
            {
              bone: "head",
              flexion: oldHead?.flexion ?? 0,
              abduction: clamp(
                "head",
                "abduction",
                (oldHead?.abduction ?? 0) - w * roll,
              ),
              twist: clamp("head", "twist", (oldHead?.twist ?? 0) + w * yaw),
            },
          ],
        };
      },
      false,
    );
    if (!table.success) return table;
    return {
      success: true,
      value: {
        start,
        end,
        times: table.value.times,
        relative: true,
        neutral: true,
        speed: 0,
        spin: 0,
        rates: new Map(),
        directTurn: () => false,
        read: buildPreparedReader(table.value.samples),
      },
    };
  }
  const { target, recruit = "auto", cue, field, delay, quiet, hanging } = part.props;
  if (delay !== undefined && (typeof delay !== "number" || delay < 0))
    return fail("service", "A delayed look requires a non-negative reaction interval.");
  const resolvedDelay: number = delay ?? 0;
  const arrival = quiet && part.props.arrival
    ? times.get(part.props.arrival)
    : undefined;
  if (quiet && (arrival === undefined || quietStart === undefined))
    return fail("timing", "The quiet-eye anticipation interval is missing.");
  const openingTime = arrival ?? start;
  if (!limits.has("hips") || !limits.has("leftEye") || !limits.has("rightEye"))
    return fail("reference", "Gaze requires the pelvis and both eyes.");
  const chain = new Set<Bone>();
  for (const eye of ["leftEye", "rightEye"] as const)
    for (
      let bone: Bone | null = eye;
      bone && !chain.has(bone);
      bone = rig.parents.get(bone) ?? null
    )
      chain.add(bone);
  if (!chain.has("head") || !chain.has("hips"))
    return fail("reference", "Eyes must descend from the head and hips.");
  const resolve = K.prepareResolvePose(
    { id: skeleton.id, bones: skeleton.bones.filter((b) => chain.has(b.bone)) },
    AutoMovieGeometryHumanoidJointAxes,
    AutoMovieHumanoidRestFrame,
  );
  function pose(joints: ReadonlyMap<Bone, Joint>, skipHead = false) {
    const filtered: Joint[] = [];
    for (const joint of joints.values()) {
      if (!chain.has(joint.bone)) continue;
      if (skipHead && (joint.bone === "neck" ||
        joint.bone === "head"))
        continue;
      filtered.push(joint);
    }
    return K.indexResolvedBones(
      resolve({ skeleton: skeleton!.id, root: null, joints: filtered }),
    );
  }
  const opening = dwell?.beneath
    ? { placed: root, joints: initial }
    : beneath(openingTime, false);
  const bones = pose(opening.joints);
  const partner = target.type === "site" && !target.along && target.entity && (dwell || target.entity !== performer)
    ? observe?.(target.entity, target.site)
    : undefined;
  const live = part.props.track === "frozen" || !partner
    ? undefined
    : (second: number, left: boolean) =>
        partner(Math.max(0, second - resolvedDelay), left);
  const final = target.type === "site" && target.entity
    ? dwell?.finalObserve?.(target.entity, target.site)
    : undefined;
  const frame = resolveFrame(
    { id: performer, root: opening.placed, bones, frames: [] },
    target,
    (id, site) => {
      const value = live
        ? live(openingTime, false)
        : partner
          ? partner(openingTime, false)
          : station?.(id, site);
      return value
        ? { success: true, value }
        : motionFailure(
            "motion.look",
            "service",
            site ?? id,
            "a bound target frame",
            "Gaze cannot locate the requested carrier.",
          );
    },
    new Map([[performer, rig]]),
  );
  if (!frame.success) return frame;
  const point = frame.value.position;
  const local = Rigid.prepareLocalPoint(opening.placed)(point);
  const eyes = V.scale(
    V.add(
      bones[Index.leftEye]!.worldPosition,
      bones[Index.rightEye]!.worldPosition,
    ),
    0.5,
  );
  const delta = Q.rotateVector(
    Q.inverse(bones[Index.hips]!.worldRotation),
    V.subtract(local, eyes),
  );
  const distance: number = V.length(delta);
  if (distance <= 0) return fail("range", "Missing gaze direction.");
  const pitchOf = (v: Vector): number => Math.atan2(-v.y, Math.hypot(v.x, v.z)) /
    Q.DEG2RAD;
  const yaw = V.heading(delta), pitch = pitchOf(delta);
  if (field !== undefined && (field <= 0 || field > 180))
    return motionFailure("motion.look", "range", field, "a field in (0, 180] degrees",
      "The gaze field is invalid.", ["props", "field"]);
  if (field !== undefined && Math.abs(yaw) > field)
    return motionFailure("motion.look", "range", yaw, "a target inside the opening gaze field",
      "The opening bearing is outside the gaze field.", ["props", "target"]);
  // Derive cervical and trunk recruitment envelopes directly from the rig's ROM.
  const headTwistRom = limits.get("head")?.twist;
  const headFlexRom = limits.get("head")?.flexion;
  // The neck takes what the head cannot, so both together bound the yaw above the trunk.
  const neckTwistRom = chain.has("neck")
    ? limits.get("neck")?.twist
    : undefined;
  const headYawMin = (headTwistRom?.min ?? 0) + (neckTwistRom?.min ?? 0);
  const headYawMax = (headTwistRom?.max ?? 0) + (neckTwistRom?.max ?? 0);
  const headPitchMin = headFlexRom?.min ?? 0;
  const headPitchMax = headFlexRom?.max ?? 0;
  const trunkRanges = [
    limits.get("spine")?.twist ?? STILL,
    limits.get("chest")?.twist ?? STILL,
  ] as const;
  // The limits that the turns of both joints share. The audit alone reads one that weighs them unlike.
  const weightOf = ({ of }: SumLimit, bone: Bone): number | undefined =>
    of.find((term) => term.bone === bone && term.axis === "twist")?.weight;
  const sumLimits = (skeleton.sumLimits ?? HumanoidRom.DEFAULT_HUMANOID_SUM_LIMITS).filter((
    limit,
  ) =>
    weightOf(limit, "spine") !== undefined && weightOf(limit, "spine") === weightOf(limit, "chest"));
  const sums = Rom.prepareJointSumLimits({ bones: skeleton.bones, sumLimits });
  /** Turn the trunk on by an angle, as far as its joints and the limits they share leave room. */
  function turnTrunk(
    joints: ReadonlyMap<Bone, Joint>,
    angle: number,
  ): readonly [INumericJoint, INumericJoint] {
    const spine = joints.get("spine"), chest = joints.get("chest");
    const from = [spine?.twist ?? 0, chest?.twist ?? 0] as const;
    function turned(delta: number): readonly [INumericJoint, INumericJoint] {
      const { angles } = splitAngle({
        from,
        delta,
        share: SPINE_TWIST_SHARE,
        ranges: trunkRanges,
      });
      return [
        {
          bone: "spine",
          flexion: spine?.flexion ?? 0,
          abduction: spine?.abduction ?? 0,
          twist: angles[0],
        },
        {
          bone: "chest",
          flexion: chest?.flexion ?? 0,
          abduction: chest?.abduction ?? 0,
          twist: angles[1],
        },
      ];
    }
    const wanted = turned(angle);
    let over = 0;
    sums.scan(
      [
        ...new Map<Bone, Joint>([...joints, ["spine", wanted[0]], ["chest", wanted[1]]]).values(),
      ],
      ({ limit, actual, bound }) => {
        const past = (actual - bound) / weightOf(sumLimits[limit]!, "spine")!;
        if (Math.abs(past) > Math.abs(over)) over = past;
      },
    );
    return over === 0
      ? wanted
      : turned(wanted[0].twist + wanted[1].twist - from[0] - from[1] - over);
  }
  const upright: ReadonlyMap<Bone, Joint> = new Map();
  const beyond = (angle: number): number => Math.sign(angle) *
    Math.max(0, Math.abs(angle) - EYE_EXCURSION_DEGREES);
  function split(yawAngle: number, pitchAngle: number) {
    const headYaw = Math.min(
      headYawMax,
      Math.max(headYawMin, beyond(yawAngle)),
    );
    const headPitch = Math.min(
      headPitchMax,
      Math.max(headPitchMin, beyond(pitchAngle)),
    );
    if (recruit === "eyes" || recruit === "head")
      return { yaw: yawAngle, headYaw, headPitch, turn: 0 };
    const [spine, chest] = turnTrunk(upright, beyond(yawAngle) - headYaw);
    return {
      yaw: yawAngle,
      headYaw,
      headPitch,
      turn: spine.twist + chest.twist,
    };
  }
  const initialAim = split(yaw, pitch);
  const { headYaw, headPitch, turn } = initialAim;
  const canTurn = turn !== 0 ||
    (live !== undefined &&
    recruit !== "eyes" &&
    recruit !== "head");
  if (canTurn && (!chain.has("chest") ||
    !chain.has("spine")))
    return fail("reference", "Missing spinal joints.");

  // Prepare hanging-arm collision checks once when the trunk can turn with free arms.
  const hangingSides: readonly AutoMovieHumanSide[] = canTurn && hanging?.length
    ? hanging
    : [];
  const bodyGeometry = hangingSides.length
    ? (rig.geometry ?? rig.segments)
    : undefined;
  if (hangingSides.length && (!bodyGeometry || !rig.resolve))
    return fail("reference", "Body collision geometry is required for hanging-arm clearance during trunk rotation.");
  const armCheckers = new Map<AutoMovieHumanSide, {
    readonly compare: ReturnType<typeof preparePairs>;
    readonly digits: readonly { readonly bone: string; readonly span: ReturnType<typeof Physics.preparePhysicalShapeSpan> }[];
  }>();
  const thighSpans = bodyGeometry
    ? bodyGeometry.segments
      .filter((s) => s.bone.endsWith("UpperLeg"))
      .flatMap((s) => s.shapes.map((shape) => ({ bone: s.bone, span: Physics.preparePhysicalShapeSpan(shape) })))
    : [];
  const lateral = { x: 1, y: 0, z: 0 };
  if (bodyGeometry) {
    for (const side of hangingSides) {
      const armBones = new Set<string>(
        bodyGeometry.segments.map((s) => s.bone).filter((bone) =>
          isArmBone(bone, side),
        ),
      );
      const digits = bodyGeometry.segments
        .filter((s) => armBones.has(s.bone) && !s.bone.endsWith("Arm"))
        .flatMap((s) => s.shapes.map((shape) => ({ bone: s.bone, span: Physics.preparePhysicalShapeSpan(shape) })));
      armCheckers.set(side, {
        compare: preparePairs(bodyGeometry, null, armBones, true),
        digits,
      });
    }
  }
  function fitHangingArm(
    side: AutoMovieHumanSide,
    joints: Map<Bone, Joint>,
    t: number,
  ): IAutoMovieResult<Joint, IAutoMovieCompilerFinding, null> {
    const bone: Bone = side === "left" ? "leftUpperArm" : "rightUpperArm";
    const prior = joints.get(bone);
    const base = prior?.abduction ?? 0;
    const range = limits.get(bone)?.abduction;
    // Match standingArms.ts descending quarter circle [base, min(90, romMax)] so abduction
    // moves the hanging arm monotonically outward away from the thigh rather than overhead.
    const maxAbduction = Math.min(90, range ? range.max : 90);
    const { compare, digits } = armCheckers.get(side)!;
    const trialJoints: Joint[] = [];
    let boneSlot = -1;
    for (const joint of joints.values()) {
      if (joint.bone === bone) boneSlot = trialJoints.length;
      trialJoints.push(joint);
    }
    if (boneSlot < 0) {
      boneSlot = trialJoints.length;
      trialJoints.push({
        bone,
        flexion: prior?.flexion ?? 0,
        abduction: base,
        twist: prior?.twist ?? 0,
      });
    }
    const clearAt = (abduction: number): { clear: boolean; depth: number } => {
      trialJoints[boneSlot] = {
        bone, flexion: prior?.flexion ?? 0, abduction, twist: prior?.twist ?? 0,
      };
      const posed = rig.resolve!({
        skeleton: skeleton!.id,
        root: null,
        joints: trialJoints,
      });
      const frames = new Map<string, Frame>();
      for (let i = 0; i < posed.length; ++i) {
        const b = posed[i];
        if (b) frames.set(b.bone, Rigid.bone(b));
      }
      let low = Infinity;
      let high = -Infinity;
      for (const thigh of thighSpans) {
        const frame = frames.get(thigh.bone);
        if (!frame) continue;
        const span = thigh.span(frame, lateral);
        low = Math.min(low, span[0]);
        high = Math.max(high, span[1]);
      }
      for (const digit of digits) {
        const frame = frames.get(digit.bone);
        if (!frame) continue;
        const span = digit.span(frame, lateral);
        if (side === "left" ? span[0] < high : span[1] > low)
          return { clear: false, depth: side === "left" ? high - span[0] : span[1] - low };
      }
      const hit = compare(frames);
      return { clear: !hit || hit.depth === 0, depth: hit?.depth ?? 0 };
    };
    const atBase = clearAt(base);
    if (atBase.clear)
      return { success: true, value: { bone, flexion: prior?.flexion ?? 0, abduction: base, twist: prior?.twist ?? 0 } };
    const atMax = clearAt(maxAbduction);
    if (!atMax.clear)
      return motionFailure("motion.look", "contact", bone,
        "a clear hanging-arm abduction inside shoulder ROM",
        `Hanging ${side} arm cannot clear the turning trunk within shoulder abduction ROM.`,
        undefined, {
          termination: "infeasible",
          witness: { task: `${performer}.${bone}`, filmSecond: t, measured: atMax.depth, bound: 0, unit: "m" },
        });
    let lo = base;
    let hi = maxAbduction;
    let best = maxAbduction;
    while (hi - lo > Film.FILM_REFINEMENT_ANGLE) {
      const mid = 0.5 * (lo + hi);
      if (clearAt(mid).clear) {
        best = mid;
        hi = mid;
      } else lo = mid;
    }
    return {
      success: true,
      value: {
        bone,
        flexion: prior?.flexion ?? 0,
        abduction: best,
        twist: prior?.twist ?? 0,
      },
    };
  }

  const lag = cue ? CUE_LEAD_SECONDS : 0;
  const saccadeTime = (degrees: number): number =>
    SACCADE_BASE_SECONDS +
      SACCADE_SECONDS_PER_DEGREE * Math.min(SACCADE_SATURATION_DEGREES, degrees);
  const duration = saccadeTime(Math.hypot(yaw, pitch));
  if (quiet && arrival !== undefined && quietStart !== undefined) {
    start = arrival - Math.min(up ?? duration, duration);
    const decisive = times.get(quiet.decisive);
    if (
      start < quietStart ||
      decisive === undefined ||
      end - Math.min(down ?? duration, duration) < decisive
    )
      return fail("timing", "The eye movement and fixation must fit inside the act.");
    knots.add(start).add(arrival);
  }
  // A conversational aside keeps the pursued head pose; only the eyes leave the target.
  const aside = dwell?.aside;
  const excursion = aside
    ? Math.min(span / 2, saccadeTime(EYE_EXCURSION_DEGREES))
    : 0;
  if (aside) knots.add(start + excursion).add(end - excursion);
  const saccade = envelope(duration, 0, true);
  const head = envelope(
    TURN_BASE_SECONDS + TURN_SECONDS_PER_DEGREE * Math.hypot(headYaw, headPitch),
    lag,
    false,
  );
  const trunk = envelope(
    TURN_BASE_SECONDS + TURN_SECONDS_PER_DEGREE * Math.abs(turn),
    lag,
    false,
  );
  const headOnly = dwell?.pass === "head";

  function solveAt(
    t: number,
    left: boolean,
  ): IAutoMovieResult<INumericJoint[], IAutoMovieCompilerFinding, null> {
    const { placed, joints } = beneath(t, left);
    const weight = saccade(t);
    const moving = live && t !== start && (weight || head(t) || trunk(t))
      ? live(t, left)
      : undefined;
    const inversePlaced = Q.inverse(placed.rotation);
    const goal = Q.rotateVector(
      inversePlaced,
      V.subtract(moving?.position ?? point, placed.position),
    );
    let aim = initialAim;
    if ((moving || dwell?.beneath) && recruit !== "eyes") {
      const base = pose(joints);
      const origin = V.scale(
        V.add(
          base[Index.leftEye]!.worldPosition,
          base[Index.rightEye]!.worldPosition,
        ),
        0.5,
      );
      const ray = Q.rotateVector(
        Q.inverse(base[Index.hips]!.worldRotation),
        V.subtract(goal, origin),
      );
      aim = split(V.heading(ray), pitchOf(ray));
    }
    const { yaw: aimYaw, headYaw: aimHeadYaw, headPitch: aimHeadPitch, turn: aimTurn } = aim;
    const elevation = aimHeadPitch * Q.DEG2RAD;
    const output: Bone[] = [];
    function write(
      bone: Bone,
      flexion: number,
      twist: number,
      w: number,
    ): void {
      const old = joints.get(bone);
      const oldF = old?.flexion ?? 0;
      const oldA = old?.abduction ?? 0;
      const oldT = old?.twist ?? 0;
      joints.set(bone, {
        bone,
        flexion: oldF + (clamp(bone, "flexion", flexion) - oldF) * w,
        abduction: oldA + (clamp(bone, "abduction", 0) - oldA) * w,
        twist: oldT + (clamp(bone, "twist", twist) - oldT) * w,
      });
      output.push(bone);
    }
    if (recruit !== "eyes") {
      const rotation = aimTurn * trunk(t);
      if (canTurn) for (const joint of turnTrunk(joints, rotation)) {
        joints.set(joint.bone, joint);
        output.push(joint.bone);
      }
      const rest = pose(joints, true);
      const azimuth = (aimHeadYaw + rotation) * Q.DEG2RAD;
      const facing = Q.rotateVector(
        Q.multiply(
          Q.inverse(rest[Index.head]!.worldRotation),
          rest[Index.hips]!.worldRotation,
        ),
        {
          x: Math.cos(elevation) * Math.sin(azimuth),
          y: -Math.sin(elevation),
          z: Math.cos(elevation) * Math.cos(azimuth),
        },
      );
      const x = pitchOf(facing), y = V.heading(facing), w = head(t);
      const a = clamp("head", "flexion", x), b = clamp("head", "twist", y);
      if (chain.has("neck")) write("neck", x - a, y - b, w);
      write("head", a, b, w);
      for (let i = 0; i < hangingSides.length; ++i) {
        const side = hangingSides[i]!;
        const bone: Bone = side === "left" ? "leftUpperArm" : "rightUpperArm";
        if (Math.abs(rotation) > 0) {
          const fitted = fitHangingArm(side, joints, t);
          if (!fitted.success) return fitted;
          joints.set(bone, fitted.value);
        } else {
          const prior = joints.get(bone);
          joints.set(bone, {
            bone,
            flexion: prior?.flexion ?? 0,
            abduction: prior?.abduction ?? 0,
            twist: prior?.twist ?? 0,
          });
        }
        output.push(bone);
      }
    }
    if (!headOnly) {
      const aimed = pose(joints);
      const inverse = Q.inverse(aimed[Index.head]!.worldRotation);
      const eyePoint = final
        ? Q.rotateVector(
            inversePlaced,
            V.subtract(final(t, left).position, placed.position),
          )
        : goal;
      const offset = aside && excursion > 0
        ? EYE_EXCURSION_DEGREES * share(Math.min(1, Math.max(0, Math.min(t - start, end - t) / excursion)))
        : 0;
      const side = aside === "left"
        ? offset
        : aside === "right"
          ? -offset
          : aside === "diagonalLeft"
            ? offset * Math.SQRT1_2
            : aside === "diagonalRight"
              ? -offset * Math.SQRT1_2
              : 0;
      const drop = aside === "up"
        ? -offset
        : aside === "down"
          ? offset
          : aside === "diagonalLeft" || aside === "diagonalRight"
            ? offset * Math.SQRT1_2
            : 0;
      const leftRay = Q.rotateVector(
        inverse,
        V.subtract(eyePoint, aimed[Index.leftEye]!.worldPosition),
      );
      const leftSeen = V.heading(leftRay);
      const leftTurn = Math.abs(leftSeen) > 90 && leftSeen * aimYaw < 0
        ? leftSeen - 360 * Math.sign(leftSeen)
        : leftSeen;
      write("leftEye", pitchOf(leftRay) + drop, leftTurn + side, weight);
      const rightRay = Q.rotateVector(
        inverse,
        V.subtract(eyePoint, aimed[Index.rightEye]!.worldPosition),
      );
      const rightSeen = V.heading(rightRay);
      const rightTurn = Math.abs(rightSeen) > 90 && rightSeen * aimYaw < 0
        ? rightSeen - 360 * Math.sign(rightSeen)
        : rightSeen;
      write("rightEye", pitchOf(rightRay) + drop, rightTurn + side, weight);
    }
    const result: INumericJoint[] = new Array(output.length);
    for (let i = 0; i < output.length; ++i) {
      const bone = output[i]!;
      const joint = joints.get(bone)!;
      result[i] =
        { bone, flexion: joint.flexion ?? 0, abduction: joint.abduction ?? 0, twist: joint.twist ?? 0 };
    }
    return { success: true, value: result };
  }

  const table = prepareKeyTable([...knots], solveAt, true);
  if (!table.success) return table;
  return {
    success: true,
    value: {
      ...(fixation ? { fixation } : {}),
      start,
      end,
      times: table.value.times,
      relative: true,
      neutral: true,
      speed: 0,
      spin: 0,
      rates: new Map(),
      directTurn: () => false,
      read: buildPreparedReader(table.value.samples),
    },
  };
}

function isArmBone(bone: string, side: AutoMovieHumanSide): boolean {
  return bone.startsWith(side)
    && !bone.endsWith("Leg") && !bone.endsWith("Foot") && !bone.endsWith("Toes")
    && !bone.endsWith("Eye") && !bone.endsWith("Shoulder");
}

function interpolateJoints(
  a: readonly INumericJoint[],
  b: readonly INumericJoint[],
  u: number,
): INumericJoint[] {
  const result: INumericJoint[] = new Array(a.length);
  for (let i = 0; i < a.length; ++i) {
    const ja = a[i]!;
    const jb = b[i]!;
    result[i] = {
      bone: ja.bone,
      flexion: ja.flexion + (jb.flexion - ja.flexion) * u,
      abduction: ja.abduction + (jb.abduction - ja.abduction) * u,
      twist: ja.twist + (jb.twist - ja.twist) * u,
    };
  }
  return result;
}

/**
 * Whether joints lie further from the line between two keys than film resolves.
 *
 * An eye looks where the trunk, the neck, the head and the eye together turn it,
 * so what each of them is off adds up.
 */
function departs(
  line: readonly INumericJoint[],
  actual: readonly INumericJoint[],
  aims: boolean,
): boolean {
  let carried = 0, eye = 0;
  for (let i = 0; i < line.length; ++i) {
    const a = line[i]!, b = actual[i]!;
    const off = Math.max(
      Math.abs(a.flexion - b.flexion),
      Math.abs(a.abduction - b.abduction),
      Math.abs(a.twist - b.twist),
    );
    if (off > Film.FILM_REFINEMENT_ANGLE) return true;
    if (a.bone === "leftEye" || a.bone === "rightEye") eye = Math.max(eye, off);
    else if (!a.bone.endsWith("UpperArm")) carried += off;
  }
  return aims && carried + eye > SIGHT_DEGREES;
}

function buildPreparedReader(
  samples: readonly IPreparedKey[],
): Keys["read"] {
  return (t: number, left: boolean) => {
    const last = samples.length - 1;
    if (t <= samples[0]!.time)
      return { frame: null, joints: [...(left ? samples[0]!.left : samples[0]!.right)] };
    if (t >= samples[last]!.time)
      return { frame: null, joints: [...(left ? samples[last]!.left : samples[last]!.right)] };
    let lo = 0;
    let hi = last;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (samples[mid]!.time <= t) lo = mid;
      else hi = mid;
    }
    const a = samples[lo]!;
    if (t === a.time)
      return { frame: null, joints: [...(left ? a.left : a.right)] };
    const b = samples[hi]!;
    if (t === b.time)
      return { frame: null, joints: [...(left ? b.left : b.right)] };
    const u = (t - a.time) / (b.time - a.time);
    return { frame: null, joints: interpolateJoints(a.right, b.left, u) };
  };
}

function prepareKeyTable(
  seedTimes: readonly number[],
  solve: (
    t: number,
    left: boolean,
  ) => IAutoMovieResult<INumericJoint[], IAutoMovieCompilerFinding, null>,
  aims: boolean,
): IAutoMovieResult<{ readonly samples: readonly IPreparedKey[]; readonly times: number[] }, IAutoMovieCompilerFinding, null> {
  const unique = [...new Set(seedTimes)].sort((a, b) => a - b);
  const start = unique[0]!;
  const end = unique[unique.length - 1]!;
  const solved: IPreparedKey[] = [];
  for (const time of unique) {
    const right = solve(time, time === end);
    if (!right.success) return right;
    const left = time === start ? right : solve(time, true);
    if (!left.success) return left;
    solved.push({ time, left: left.value, right: right.value });
  }
  const output: IPreparedKey[] = [solved[0]!];
  function refine(
    a: IPreparedKey,
    b: IPreparedKey,
  ): IAutoMovieResult<true, IAutoMovieCompilerFinding, null> {
    const span = b.time - a.time;
    if (span <= MIN_SUBDIVISION_SPAN) {
      output.push(b);
      return { success: true, value: true };
    }
    const mid = a.time + CHECKED * span;
    const actual = solve(mid, false);
    if (!actual.success) return actual;
    if (
      !departs(interpolateJoints(a.right, b.left, CHECKED), actual.value, aims)
    ) {
      output.push(b);
      return { success: true, value: true };
    }
    const leftMid = solve(mid, true);
    if (!leftMid.success) return leftMid;
    const midKey: IPreparedKey = {
      time: mid,
      left: leftMid.value,
      right: actual.value,
    };
    const first = refine(a, midKey);
    if (!first.success) return first;
    return refine(midKey, b);
  }
  for (let i = 0; i + 1 < solved.length; ++i) {
    const res = refine(solved[i]!, solved[i + 1]!);
    if (!res.success) return res;
  }
  return {
    success: true,
    value: { samples: output, times: output.map((k) => k.time) },
  };
}
