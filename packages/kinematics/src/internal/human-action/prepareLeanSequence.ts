import { AutoMovieGeometryMotionSampling as Sampling } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanAction } from "./IHumanAction";
import { poseKeys } from "./poseKeys";
import { prepareTrunk } from "./prepareTrunk";

/**
 * A falling and a rising spinal inclination over the same interval use
 * complementary minimum-jerk weights. Interpolate their admitted endpoint
 * angles once so that neither track replaces the other at a shared key.
 */
export function prepareLeanSequence(
  parts: readonly IHumanAction.Part[],
  times: Parameters<typeof prepareTrunk>[1],
  root: Parameters<typeof prepareTrunk>[2],
  entered: Parameters<typeof prepareTrunk>[3],
  rig: Parameters<typeof prepareTrunk>[4],
): (ReturnType<typeof prepareTrunk> & { first?: Lean }) | null | undefined {
  const leans = parts.filter((p): p is Lean => p.type === "trunkLean");
  if (
    leans.length < 2 ||
    leans.some(({ props }) => props.share !== "spine" || props.shift !== undefined)
  )
    return;
  const first = leans[0]!.props;
  if (first.rise !== 0 || leans.at(-1)!.props.fall !== 0) return;
  const peaks = [first.start];
  for (let i = 1; i < leans.length; ++i) {
    const previous = leans[i - 1]!.props;
    const { rise } = leans[i]!.props;
    const { fall } = previous;
    if (typeof fall !== "object" || typeof rise !== "object" ||
        fall.start !== peaks[i -
          1] || rise.start !== fall.start || rise.end !== fall.end ||
        previous.end !== fall.end || leans[i]!.props.start !== rise.start) return;
    peaks.push(fall.end);
  }
  if (peaks.at(-1) !== leans.at(-1)!.props.end) return;
  const instants = peaks.map((name) => ({
    name,
    filmSecond: times.get(name) ?? NaN,
  }));
  const keys: IAutoMovieMotionHumanPartPoseKeys.IKey<string>[] = [];
  for (const [i, lean] of leans.entries()) {
    const track = prepareTrunk(lean, times, root, entered, rig);
    if (!track.success) return track;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of track.value.read(instants[i]!.filmSecond, false).joints)
      joints[joint.bone] =
        [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
    keys.push({
      time: peaks[i]!,
      posture: {
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        limbs: {},
        joints,
      },
    });
  }
  const track = poseKeys(
    { instants },
    { frame: "entry", channels: ["trunk"], keys },
    root,
    entered,
    ["spine", "chest"],
    Sampling.prepareMinimumJerk(),
  );
  return track && { success: true as const, value: track, first: leans[0] };
}

type Lean = Extract<IHumanAction.Part, { type: "trunkLean" }>;
