import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandSequenceContact as Contact,
  IAutoMovieMotionHumanHandSequencePose as Pose,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { digitChains } from "./digitChains";
import type { IHumanAction } from "../human-action/IHumanAction";
import { poseKeys } from "../human-action/poseKeys";
import { motionFailure } from "../motion/motionFailure";

type Hand = Extract<IHumanAction.Part, { type: "handSequence" | "handShape" | "reachArm" }>;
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
  fit?: (contact: Contact, index: number) => Result<readonly IAutoMovieJointPose[], Finding, null>,
): Result<Track, Finding, null> {
  const { side, start = "start" } = part.props;
  const chain = digitChains(side);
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
  // Keep the authored presets of HumanHandShape (c86e551ac2^) on both
  // channels. Neutral-0 now places the extended thumb in the palm plane.
  function preset(shape: IAutoMovieMotionHumanHand.Shape, curl = 0): Joints {
    const folded = shape === "fist" || shape === "point";
    const joints: Joints = {};
    const finger = shape === "relaxed" ? [35, 30, 20] : [0, 0, 0];
    const thumb = folded ? [0, 40, 50] : shape === "relaxed" ? [0, 25, 25] : [0, 0, 0];
    const curled = [85, 95, 90];
    for (const [name, segments] of Object.entries(chain)) {
      const angles = name === "thumb" ? thumb :
        folded && !(shape === "point" && name === "index") ? curled : finger;
      const extra = name === "thumb" ? 0 : curl;
      segments.forEach((bone, i) => { joints[bone] = [angles[i]! + extra, 0, 0]; });
    }
    return joints;
  }
  if (part.type === "reachArm") {
    const { shape, stages, back } = part.props;
    const stage = stages[0];
    if (shape !== "point" || stages.length !== 1 || stage?.type !== "goal")
      return motionFailure("motion.hand", "service", shape ?? null, "a single pointing goal",
        "The hand shape needs a different digit track.", ["shape"]);
    const point = preset(shape);
    const release = stage.end ?? back ?? "end";
    const keys = start === stage.start ? [] : [key(start, {}, true)];
    keys.push(key(stage.start, point, true));
    if (stage.start !== release) keys.push(key(release, point, true));
    if (back && back !== release) keys.push(key(back, {}, true));
    return bind(keys, Object.values(chain).flat());
  }
  if (part.type === "handShape") {
    const { shape, curl = 0, end } = part.props;
    if (!["point", "fist", "relaxed", "flat", "bridge"].includes(shape))
      return motionFailure("motion.hand", "service", shape, "a named hand shape",
        "This named shape has no bound clinical joint angles.", ["shape"]);
    const pose = preset(shape, curl);
    return bind([key(start, pose, true), key(end ?? "end", end === undefined ? pose : {}, true)],
      Object.values(chain).flat());
  }

  const { keys, back } = part.props;
  const poses: Map<Digit, Map<number, Joints>> = new Map();
  const holds = new Map<Digit, Set<number>>();
  for (const [i, item] of keys.entries()) {
    if (item.event !== undefined) return motionFailure("motion.hand", "service", item.event,
      "an event bound on the action clock", "A finger event needs an emitted instant.", ["keys", i, "event"]);
    for (const [j, digit] of item.digits.entries()) {
      const path: (string | number)[] = ["keys", i, "digits", j];
      const name: Digit = digit.type === "pose" ? digit.digit :
        digit.digit === "thumbTip" || digit.digit === "thumbPad" ? "thumb" :
        digit.digit === "indexTip" || digit.digit === "indexPad" ? "index" :
        digit.digit === "middleTip" || digit.digit === "middlePad" ? "middle" :
        digit.digit === "ringTip" || digit.digit === "ringPad" ? "ring" : "little";
      const changes: Map<number, Joints> = poses.get(name) ?? new Map();
      if (changes.has(i)) return motionFailure("motion.hand", "duplicate", digit.digit,
        "one pose per digit at a key", "The digit was already set at this instant.", [...path, "digit"]);
      if (digit.type === "contact") {
        if (!fit) return motionFailure("motion.hand", "service", digit.digit, "a digit fit on the posed wrist",
          "Contact keys require the final wrist pose.", [...path, "target"]);
        const result = fit(digit, i);
        if (!result.success) return result;
        const angles: Joints = {};
        for (const joint of result.value)
          angles[joint.bone] = [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
        if (chain[name].some((bone) => !angles[bone])) return motionFailure("motion.hand", "reference", name,
          "a complete fitted digit", "The solved pose is missing a segment.", path);
        changes.set(i, angles);
        if (digit.hold !== false && i + 1 < keys.length) {
          const stops = holds.get(name) ?? new Set<number>();
          stops.add(i);
          stops.add(i + 1);
          holds.set(name, stops);
        }
      } else {
        const [first, second, third] = chain[name];
        changes.set(i, {
          [first]: [digit.flexion[0], digit.spread ?? 0, 0],
          [second]: [digit.flexion[1], 0, 0],
          [third]: [digit.flexion[2], 0, 0],
        });
      }
      poses.set(name, changes);
    }
  }
  const tracks: Track[] = [];
  for (const [digit, changes] of poses) {
    const selected = chain[digit];
    let joints: Joints = {};
    const frames: Key[] = [key(start, joints, true)];
    for (const [i, item] of keys.entries()) {
      const pose: Joints | undefined = changes.get(i);
      if (pose) joints = pose;
      // Both tangents of an omitted digit's hold must vanish. Other digits
      // can pass through the same instant without a stop.
      const hold: boolean = !pose || (i + 1 < keys.length && !changes.has(i + 1));
      frames.push(key(item.time, joints, hold || !!item.stop || !!holds.get(digit)?.has(i)));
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
