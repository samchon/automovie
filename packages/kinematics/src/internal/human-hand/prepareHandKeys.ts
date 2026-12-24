import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieMotionHumanHandSequenceContact as Contact,
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanHandSequencePose as Pose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseKeys } from "../human-action/poseKeys";
import { motionFailure } from "../motion/motionFailure";
import { digitChains } from "./digitChains";
import { handPreset } from "./handPreset";

export function prepareHandKeys(
  row: Pick<Reader.IAction, "instants">,
  part: Hand,
  root: Frame,
  entered: readonly IAutoMovieJointPose[],
  bones: Iterable<Bone>,
  fit?: (
    contact: Contact,
    index: number,
  ) => Result<readonly IAutoMovieJointPose[], Finding, null>,
): Result<Track, Finding, null> {
  const side = part.type === "strike"
    ? part.props.effector?.type === "hand"
      ? part.props.effector.side
      : "right"
    : part.props.side;
  const start = part.type === "traceSwipe"
    ? (part.props.travel?.[0] ?? "start")
    : part.type === "reachPoint"
      ? "start"
      : (part.props.start ?? "start");
  const chain = digitChains(side);
  const available: Set<Bone> = new Set(bones);
  function key(time: string, joints: Joints, stop: boolean): Key {
    return {
      time,
      stop,
      posture: {
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        limbs: {},
        joints,
      },
    };
  }
  function bind(
    keys: Key[],
    selected: readonly Bone[],
  ): Result<Track, Finding, null> {
    for (const bone of selected) if (!available.has(bone))
      return motionFailure("motion.hand", "reference", bone, "a complete articulated digit",
        "The requested finger segment is absent from the rig.", ["side"]);
    const track: Track | null = poseKeys(
      row,
      { frame: "entry", channels: [`${side}Hand`], keys },
      root,
      entered,
      selected,
    );
    if (!track) return motionFailure("motion.hand", "timing", start, "strictly ordered hand instants",
      "A key or a boundary is missing or out of order.", ["keys"]);
    // Detect division overflow in digit rate computation.
    for (const [bone, rate] of track.rates) if (Math.abs(rate) === Infinity)
      return motionFailure("motion.hand", "range", bone, "representable digit motion",
        "The angle or the time span exceeds the curve's range.", ["keys"]);
    return { success: true, value: track };
  }
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const distinct = (a: string, b: string): boolean => {
    const ta = times.get(a);
    const tb = times.get(b);
    return ta !== undefined && tb !== undefined ? ta !== tb : a !== b;
  };
  if (part.type === "strike") {
    const pose = handPreset(chain, "fist");
    const keys = !distinct(start, part.props.time)
      ? []
      : [key(start, {}, true)];
    keys.push(key(part.props.time, pose, true));
    if (part.props.end && distinct(part.props.end, part.props.time))
      keys.push(key(part.props.end, pose, true));
    return bind(keys, Object.values(chain).flat());
  }
  if (part.type === "reachArm") {
    const { shape, stages, back } = part.props;
    const first = stages[0];
    const last = stages[stages.length - 1];
    if ((shape !== "point" &&
      shape !== "fist" &&
      shape !== "flat") || !first || !last ||
        stages.some((stage) => stage.type !== "goal"))
      return motionFailure("motion.hand", "service", shape ?? null, "one or more pointing, flat or fist goal stages",
        "The hand shape needs a different digit track.", ["shape"]);
    const pose = handPreset(chain, shape);
    const release = last.end ?? back ?? "end";
    const keys = !distinct(start, first.start) ? [] : [key(start, {}, true)];
    keys.push(key(first.start, pose, true));
    if (distinct(first.start, release)) keys.push(key(release, pose, true));
    if (back && distinct(back, release)) keys.push(key(back, {}, true));
    return bind(keys, Object.values(chain).flat());
  }
  if (part.type === "reachPoint" || part.type === "traceSwipe") {
    // The finger is straight throughout its work and opens on the way there and back.
    const pose = handPreset(chain, "point");
    const [first, last, back] = part.type === "traceSwipe"
      ? [...part.props.at, part.props.travel?.[1] ?? "end"]
      : [
          part.props.times.point,
          part.props.times.relax === undefined ? "end" : part.props.times.point,
          part.props.times.relax,
        ];
    const keys = !distinct(start, first) ? [] : [key(start, {}, true)];
    keys.push(key(first, pose, true));
    if (distinct(first, last)) keys.push(key(last, pose, true));
    if (back !== undefined && distinct(last, back))
      keys.push(key(back, {}, true));
    return bind(keys, Object.values(chain).flat());
  }
  if (part.type === "handShape") {
    const { shape, curl = 0, end } = part.props;
    if (!["point", "fist", "relaxed", "flat", "bridge"].includes(shape))
      return motionFailure("motion.hand", "service", shape, "a named hand shape",
        "This named shape has no bound clinical joint angles.", ["shape"]);
    const pose = handPreset(chain, shape, curl);
    // With no lead-in, start at the entered angles. The first and last
    // interior instants delimit the plateau between formation and release.
    const opening = row.instants.find((at) => at.name === start)?.filmSecond;
    const closing = row.instants.find(
      (at) => at.name === (end ?? "end"),
    )?.filmSecond;
    if (opening !== undefined && closing !== undefined &&
        opening === row.instants.find((at) => at.name === "start")?.filmSecond) {
      const interior = row.instants.filter((at) => opening < at.filmSecond && at.filmSecond < closing)
        .sort((a, b) => a.filmSecond - b.filmSecond);
      const first = interior[0];
      const last = interior.at(-1);
      if (first && last) {
        const keys = [key(start, {}, true), key(first.name, pose, true)];
        if (end !== undefined && first.filmSecond < last.filmSecond)
          keys.push(key(last.name, pose, true));
        keys.push(key(end ?? "end", end === undefined ? pose : {}, true));
        return bind(keys, Object.values(chain).flat());
      }
    }
    return bind(
      [
        key(start, pose, true),
        key(end ?? "end", end === undefined ? pose : {}, true),
      ],
      Object.values(chain).flat(),
    );
  }

  const { keys, back } = part.props;
  const poses: Map<Digit, Map<number, Joints>> = new Map();
  const holds = new Map<Digit, Set<number>>();
  for (const [i, item] of keys.entries()) {
    if (item.event !== undefined) {
      const at = row.instants.find((anchor) => anchor.name === item.time);
      if (
        !at ||
        !row.instants.some((anchor) => anchor.name === item.event && anchor.filmSecond === at.filmSecond)
      )
        return motionFailure("motion.hand", "reference", item.event, "an event at the digit key",
          "The finger event is absent or has a different instant.", ["keys", i, "event"]);
    }
    for (const [j, digit] of item.digits.entries()) {
      const path: (string | number)[] = ["keys", i, "digits", j];
      const name: Digit = digit.type === "pose"
        ? digit.digit
        : digit.digit === "thumbTip" || digit.digit === "thumbPad"
          ? "thumb"
          : digit.digit === "indexTip" || digit.digit === "indexPad"
            ? "index"
            : digit.digit === "middleTip" || digit.digit === "middlePad"
              ? "middle"
              : digit.digit === "ringTip" || digit.digit === "ringPad"
                ? "ring"
                : "little";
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
          angles[joint.bone] =
            [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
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
      const hold: boolean = !pose ||
        (i + 1 < keys.length &&
        !changes.has(i + 1));
      frames.push(
        key(
          item.time,
          joints,
          hold || !!item.stop || !!holds.get(digit)?.has(i),
        ),
      );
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
  return {
    success: true,
    value: {
      ...first,
      rates: new Map(tracks.flatMap((track) => [...track.rates])),
      read(second, left) {
        return {
          frame: null,
          joints: tracks.flatMap((track) => track.read(second, left).joints),
        };
      },
      jointRates(second, left) {
        return tracks.flatMap((track) => track.jointRates(second, left));
      },
    },
  };
}
type Hand = Extract<IHumanAction.Part, { type: "handSequence" | "handShape" | "reachArm" | "strike" | "reachPoint" | "traceSwipe" }>;
type Track = NonNullable<ReturnType<typeof poseKeys>>;
type Key = IAutoMovieMotionHumanPartPoseKeys.IKey<string>;
type Digit = Pose["digit"];

type Joints = IAutoMovieMotionHumanPosture["joints"];
