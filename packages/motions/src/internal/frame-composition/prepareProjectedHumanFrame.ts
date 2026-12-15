import { AutoMovieCoreTransform } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMoviePrepareChainConstants,
} from "@automovie/interface";

import { AutoMovieMotionHumanEvaluator } from "../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import type { IPrepareProjectedHumanFrameRow as IRow } from "./IPrepareProjectedHumanFrameRow";
import { prepareProjectedHumanFrameInclude as include } from "./prepareProjectedHumanFrameInclude";
import { prepareProjectedHumanFrameProject as project } from "./prepareProjectedHumanFrameProject";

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
  const output: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>();
  for (const bone of requested)
    if (reachable.has(bone)) include(body, output, bone);
  if (output.size === reachable.size) return undefined;

  const reads: Set<AutoMovieHumanoidBone> = new Set(output);
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [];
  for (let i: number = motion.tracks.length - 1; i >= 0; --i) {
    const track: IAutoMovieMotionHumanPreparedTrack = motion.tracks[i]!;
    if (track.type === "prop") continue;
    if (track.source !== undefined) return undefined;
    if (track.type === "root") tracks.push(track);
    else if (track.type === "joint") {
      if (reads.has(track.bone)) tracks.push(track);
    } else if (track.type === "limb") {
      const constants: IAutoMoviePrepareChainConstants.IConstants | undefined =
        body.chains[track.limb];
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
  const sample: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareSample> =
    AutoMovieMotionHumanEvaluator.prepareSample(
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
      root: AutoMovieCoreTransform.of(
        posture.root,
        humanPostureHeading(posture),
      ),
      joints: rows.map((row): IAutoMovieJointPose =>
        project(body, posture, row),
      ),
    };
  };
}
