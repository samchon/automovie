import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanHandSequencePose as Pose,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseKeys } from "../human-action/poseKeys";
import { motionFailure } from "../motion/motionFailure";

type Hand = Extract<IHumanAction.Part, { type: "handSequence" | "handShape" }>;
type Track = NonNullable<ReturnType<typeof poseKeys>>;
type Key = IAutoMovieMotionHumanPartPoseKeys.IKey<string>;
type Digit = Pose["digit"];
type Joints = IAutoMovieMotionHumanPosture["joints"];

export function prepareHandKeys(
  row: Pick<Reader.IAction, "instants">,
  part: Hand,
  root: Frame,
  entered: readonly IAutoMovieJointPose[],
  bones: Iterable<Bone>,
): Result<Track, Finding, null> {
  const { side, start = "start" } = part.props;
  const chain: Record<Digit, readonly [Bone, Bone, Bone]> = {
    thumb: [`${side}ThumbMetacarpal`, `${side}ThumbProximal`, `${side}ThumbDistal`],
    index: [`${side}IndexProximal`, `${side}IndexIntermediate`, `${side}IndexDistal`],
    middle: [`${side}MiddleProximal`, `${side}MiddleIntermediate`, `${side}MiddleDistal`],
    ring: [`${side}RingProximal`, `${side}RingIntermediate`, `${side}RingDistal`],
    little: [`${side}LittleProximal`, `${side}LittleIntermediate`, `${side}LittleDistal`],
  };
  const available: Set<Bone> = new Set(bones);
  function key(time: string, joints: Joints, stop: boolean): Key {
    return { time, stop, posture: { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, limbs: {}, joints } };
  }
  function bind(keys: Key[], selected: readonly Bone[]): Result<Track, Finding, null> {
    for (const bone of selected) if (!available.has(bone))
      return motionFailure("motion.hand", "reference", bone, "a complete articulated digit",
        "The requested finger segment is absent from the rig.", ["side"]);
    const track: Track | null = poseKeys(row, { frame: "entry", channels: [`${side}Hand`], keys },
      root, entered, selected);
    if (!track) return motionFailure("motion.hand", "timing", start, "strictly ordered hand instants",
      "A key or a boundary is missing or out of order.", ["keys"]);
    for (const [bone, rate] of track.rates) if (!(rate <= Number.MAX_VALUE))
      return motionFailure("motion.hand", "range", bone, "representable digit motion",
        "The angle or the time span exceeds the curve's range.", ["keys"]);
    return { success: true, value: track };
  }
  if (part.type === "handShape") {
    const { shape, curl = 0, end } = part.props;
    if (shape !== "flat") return motionFailure("motion.hand", "service", shape,
      "a shape with calibrated angles or explicit digit poses",
      "This named shape has no bound clinical joint angles.", ["shape"]);
    // Canonical Human Neutral-0 extends the fingers in the palm plane and
    // continues the thumb along its metacarpal (humanCanonicalBodyPrepare).
    const selected: Bone[] = Object.values(chain).flat();
    const flat: Joints = {};
    for (const bone of selected) flat[bone] = [curl, 0, 0];
    return bind([key(start, flat, true), key(end ?? "end", end === undefined ? flat : {}, true)], selected);
  }

  const { keys, back } = part.props;
  const poses: Map<Digit, Map<number, Pose>> = new Map();
  for (const [i, item] of keys.entries()) {
    if (item.event !== undefined) return motionFailure("motion.hand", "service", item.event,
      "an event bound on the action clock", "A finger event needs an emitted instant.", ["keys", i, "event"]);
    for (const [j, digit] of item.digits.entries()) {
      const path: (string | number)[] = ["keys", i, "digits", j];
      if (digit.type === "contact") {
        let target = digit.target;
        while (target.type === "offset" || target.type === "proportional" || target.type === "extended")
          target = target.of;
        const name: string = target.type === "site" ? target.entity ?? target.site : target.type;
        return motionFailure("motion.hand", "service", name, "a digit fit on the posed wrist",
          "The requested tip or pad requires a contact solve after fitting the arm.", [...path, "target"]);
      }
      const changes: Map<number, Pose> = poses.get(digit.digit) ?? new Map();
      if (changes.has(i)) return motionFailure("motion.hand", "duplicate", digit.digit,
        "one pose per digit at a key", "The digit was already set at this instant.", [...path, "digit"]);
      changes.set(i, digit);
      poses.set(digit.digit, changes);
    }
  }
  const tracks: Track[] = [];
  for (const [digit, changes] of poses) {
    const selected = chain[digit];
    const [first, second, third] = selected;
    let joints: Joints = {};
    const frames: Key[] = [key(start, joints, true)];
    for (const [i, item] of keys.entries()) {
      const pose: Pose | undefined = changes.get(i);
      if (pose) joints = {
        [first]: [pose.flexion[0], pose.spread ?? 0, 0],
        [second]: [pose.flexion[1], 0, 0],
        [third]: [pose.flexion[2], 0, 0],
      };
      // Both tangents of an omitted digit's hold must vanish. Other digits
      // can pass through the same instant without a stop.
      const hold: boolean = !pose || (i + 1 < keys.length && !changes.has(i + 1));
      frames.push(key(item.time, joints, hold || !!item.stop));
    }
    if (back !== undefined) frames.push(key(back, {}, true));
    const track = bind(frames, selected);
    if (!track.success) return track;
    tracks.push(track.value);
  }
  const first: Track | undefined = tracks[0];
  if (!first) return motionFailure("motion.hand", "parameter", side, "one or more digit poses",
    "The sequence writes no digits.", ["keys"]);
  if (tracks.length === 1) return { success: true, value: first };
  return { success: true, value: {
    ...first,
    rates: new Map(tracks.flatMap((track) => [...track.rates])),
    read(second, left) {
      return { frame: null, joints: tracks.flatMap((track) => track.read(second, left).joints) };
    },
    jointRates(second, left) {
      return tracks.flatMap((track) => track.jointRates(second, left));
    },
  } };
}
