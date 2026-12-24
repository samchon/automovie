import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieMotionHumanBase as Base,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { poseKeys } from "../human-action/poseKeys";
import { supportPosture } from "../human-support/supportPosture";
import type { IRig } from "../performance/retainedRigs";

export function aerialPosture(
  keys: readonly Base.ISupportKey<string>[],
  instants: Reader.IAction["instants"],
  root: Frame,
  rig: IRig,
  entered: readonly IAutoMovieJointPose[],
  start: number,
  end: number,
  release?: readonly IAutoMovieJointPose[],
) {
  const entry = new Map(entered.map((j) => [j.bone, j]));
  const selected = new Set<Bone>();
  const times = new Map(instants.map((a) => [a.name, a.filmSecond]));
  const rows = [];
  for (const key of keys) {
    const time: number | undefined = times.get(key.time);
    const posture = supportPosture(key, entry, rig.parents);
    if (time === undefined || !(start <= time &&
      time <= end) || !posture)
      return null;
    for (const bone of Object.keys(posture.joints) as Bone[])
      selected.add(bone);
    rows.push({ time: key.time, posture, stop: key.stop });
  }
  if (!rows.length) return null;
  if (times.get(rows[0]!.time) !== start) {
    const opening = instants.find((a) => a.filmSecond === start);
    if (!opening) return null;
    rows.unshift({
      time: opening.name,
      stop: true,
      posture: supportPosture({ time: opening.name, posture: "entered" }, entry, rig.parents)!,
    });
  }
  if (times.get(rows[rows.length - 1]!.time) !== end) {
    const close = instants.find((a) => a.filmSecond === end);
    if (!close) return null;
    rows.push({ ...rows[rows.length - 1]!, time: close.name, stop: true });
  }
  for (const { bone, flexion, abduction, twist } of release ?? []) {
    selected.add(bone);
    const base = AutoMovieHumanoidRestFrame[bone];
    rows[0]!.posture.joints[bone] = [flexion ?? base?.flexion?.neutral ?? 0,
      abduction ?? base?.abduction?.neutral ?? 0, twist ?? base?.twist?.neutral ?? 0];
  }
  for (const row of rows) for (const bone of selected) {
    const base = AutoMovieHumanoidRestFrame[bone], joint = entry.get(bone);
    row.posture.joints[bone] ??= [joint?.flexion ?? base?.flexion?.neutral ?? 0,
      joint?.abduction ?? base?.abduction?.neutral ?? 0, joint?.twist ?? base?.twist?.neutral ?? 0];
  }
  const result = poseKeys(
    { instants },
    { keys: rows, frame: "entry" },
    root,
    entered,
    selected,
  );
  if (!result || !(result.spin <= Number.MAX_VALUE) ||
      [...result.rates.values()].some((v) => !(v <= Number.MAX_VALUE))) return null;
  return result;
}
