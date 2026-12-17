import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionInterval,
  IAutoMoviePose,
} from "@automovie/interface";

import { isHumanBearingCurveFixed as fixed } from "./isHumanBearingCurveFixed";
import { readHumanBearingCells as bearingCells } from "./readHumanBearingCells";

/** Read the world root cells and fixed direct joints spanning a bearing window. */
export function prepareHumanBearingTranslation(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  window: IAutoMovieMotionInterval,
  offset: number,
  pose?: IAutoMoviePose,
): IAutoMovieMotionHumanPreparedPosture.IRigidTranslation | undefined {
  const { start, end } = window;
  let root: IAutoMovieMotionHumanPreparedRoot | undefined;
  const joints: Set<AutoMovieHumanoidBone> = new Set();
  for (const track of tracks) {
    // The last pose writer runs independently of its track's active interval.
    if (track.type === "posture" &&
        (track.placed !== undefined || track.preparePlaced !== undefined))
      return undefined;
    if (
      track.end <= Math.max(start, track.start) ||
      track.start >= end ||
      track.type === "prop"
    )
      continue;
    if (
      track.start > start ||
      track.end < end ||
      track.weight !== undefined ||
      track.mask !== undefined ||
      track.source !== undefined
    )
      return undefined;
    if (
      track.type === "joint" &&
      track.blend === "replace" &&
      track.transition !== true &&
      track.angles.width === 3 &&
      fixed(track.angles)
    ) {
      joints.add(track.bone);
      continue;
    }
    if (
      track.type !== "root" ||
      root !== undefined ||
      track.blend === "add" ||
      track.input !== undefined ||
      track.position.width !== 3 ||
      track.rotation.width !== 4 ||
      !fixed(track.rotation)
    )
      return undefined;
    root = track;
  }
  if (
    root === undefined ||
    pose?.joints.some(({ bone }): boolean => !joints.has(bone))
  )
    return undefined;
  return bearingCells(root.position, window, offset);
}
