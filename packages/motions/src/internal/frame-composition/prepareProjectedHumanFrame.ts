import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePlantChain,
  IAutoMoviePose,
} from "@automovie/interface";

import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";

/** Bind the exact joint and writer dependencies of a direct world-space motion. */
export function prepareProjectedHumanFrame(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  requested: readonly AutoMovieHumanoidBone[],
): ((t: number) => IAutoMoviePose) | undefined {
  const { id, bones } = body.skeleton;
  const reachable: ReadonlySet<AutoMovieHumanoidBone> = new Set(
    body.topology.reachableBones,
  );
  const output = new Set<AutoMovieHumanoidBone>();
  for (const bone of requested)
    if (reachable.has(bone)) include(body, output, bone);
  if (output.size === reachable.size) return undefined;

  const reads = new Set(output);
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [];
  for (let i: number = motion.tracks.length - 1; i >= 0; --i) {
    const track: IAutoMovieMotionHumanPreparedTrack = motion.tracks[i]!;
    if (track.type === "prop") continue;
    if (track.source !== undefined) return undefined;
    if (track.type === "root") tracks.push(track);
    else if (track.type === "joint") {
      if (reads.has(track.bone)) tracks.push(track);
    } else if (track.type === "limb") {
      const constants = body.chains[track.limb];
      if (
        constants === undefined ||
        track.on !== undefined ||
        track.input !== undefined ||
        track.inputFollow !== undefined
      )
        return undefined;
      const { upper, lower, effector }: IAutoMoviePlantChain = constants.chain;
      if (!reads.has(upper) && !reads.has(lower) && !reads.has(effector))
        continue;
      // The chain hangs from its parent and may blend with previous writes.
      include(body, reads, effector);
      tracks.push(track);
    } else return undefined;
  }
  const sample = AutoMovieMotionHumanEvaluator.prepareSample(
    body,
    { ...motion, tracks: tracks.reverse() },
    true,
  );
  const settled: ReadonlySet<AutoMovieHumanoidBone> = new Set(body.settled);
  const rows: readonly IRow[] = bones.flatMap(({ bone }): IRow[] =>
    output.has(bone) ? [{ bone, settled: settled.has(bone) }] : [],
  );
  return (t: number): IAutoMoviePose => {
    const { posture } = sample(t, []);
    return {
      skeleton: id,
      root: AutoMovieEngineTransform.of(
        posture.root,
        humanPostureHeading(posture),
      ),
      joints: rows.map((row): IAutoMovieJointPose => project(body, posture, row)),
    };
  };
}

function include(
  body: IAutoMovieMotionHumanBody,
  set: Set<AutoMovieHumanoidBone>,
  bone: AutoMovieHumanoidBone,
): void {
  for (
    let at: AutoMovieHumanoidBone | null | undefined = bone;
    at != null && !set.has(at);
    at = body.bones[AutoMovieEngineBoneIndex[at]]?.parent
  )
    set.add(at);
}

function project(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  { bone, settled }: IRow,
): IAutoMovieJointPose {
  const angles: IAutoMovieMotionHumanPosture["joints"][AutoMovieHumanoidBone] =
    posture.joints[bone];
  const flexion: number = angles?.[0] ?? 0;
  const abduction: number = angles?.[1] ?? 0;
  const twist: number = angles?.[2] ?? 0;
  // With no posture goals, layers or carry, the ordinary final plant is its
  // plain per-joint clamp followed by the clinical zero defaults of the pose.
  if (settled) return { bone, flexion, abduction, twist };
  const clamped: IAutoMovieJointPose = body.projection.joints.values(
    bone,
    flexion,
    abduction,
    twist,
  );
  return {
    bone,
    flexion: clamped.flexion ?? 0,
    abduction: clamped.abduction ?? 0,
    twist: clamped.twist ?? 0,
  };
}

interface IRow {
  readonly bone: AutoMovieHumanoidBone;
  readonly settled: boolean;
}
