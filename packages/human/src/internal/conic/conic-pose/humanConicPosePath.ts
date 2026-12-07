import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicPose,
} from "@automovie/interface";

import { humanConicPoseAngles } from "./humanConicPoseAngles";
import { humanConicPoseShare } from "./humanConicPoseShare";

/** A path's runs and turns in arclength. A straight joint keeps its half as the stretch its set-backs span, which the engine walks as plain line. */
export function humanConicPosePath(
  centres: readonly AutoMovieVector3Tuple[],
  given: readonly number[],
): IAutoMovieHumanConicPose.IPath {
  const lengths: number[] = centres
    .slice(1)
    .map((p: AutoMovieVector3Tuple, i: number): number =>
      Math.hypot(
        p[0] - centres[i]![0],
        p[1] - centres[i]![1],
        p[2] - centres[i]![2],
      ),
    );
  const turned: number[] = humanConicPoseAngles(centres);
  const setbacks: number[] = turned.map(
    (angle: number, i: number): number => given[i]! * humanConicPoseShare(angle),
  );
  const starts: number[] = [];
  let s: number = 0;
  for (let i: number = 0; i < turned.length; ++i) {
    s += lengths[i]! - (i >= 1 ? setbacks[i - 1]! : 0) - setbacks[i]!;
    starts.push(s);
    s += 2 * given[i]!;
  }
  return {
    lengths,
    angles: turned,
    halves: [...given],
    setbacks,
    starts,
    total: s + lengths.at(-1)! - (setbacks.at(-1) ?? 0),
  };
}
