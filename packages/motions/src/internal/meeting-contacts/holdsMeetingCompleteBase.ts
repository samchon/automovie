import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
} from "@automovie/interface";

export function holdsMeetingCompleteBase(
  beneath: readonly IAutoMovieMotionHumanPreparedPart[],
  pose: IAutoMoviePose,
  start: number,
  end: number,
): boolean {
  let root: boolean = false;
  const joints: Set<AutoMovieHumanoidBone> = new Set();
  for (const { tracks } of beneath)
    for (const track of tracks) {
      if (track.start > start || track.end < end) continue;
      if (track.type === "root") root ||= track.blend !== "add";
      else if (track.type === "joint") joints.add(track.bone);
    }
  return root && pose.joints.every(({ bone }): boolean => joints.has(bone));
}
