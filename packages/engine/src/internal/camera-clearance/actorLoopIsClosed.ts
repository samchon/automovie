import { IAutoMovieMotion } from "@automovie/interface";

import { maximumScale } from "./maximumScale";
import { sameComponents } from "./sameComponents";

/**
 * Whether a looping actor returns its root translation and radius to the seam.
 */
export function actorLoopIsClosed(motion: IAutoMovieMotion): boolean {
  if (motion.loop !== "repeat") return true;
  const first:
    | IAutoMovieMotion["keyframes"][number]["pose"]["root"]
    | undefined = motion.keyframes[0]?.pose.root;
  const last:
    | IAutoMovieMotion["keyframes"][number]["pose"]["root"]
    | undefined = motion.keyframes[motion.keyframes.length - 1]?.pose.root;
  if (first === undefined || last === undefined) return false;
  if (first === null || last === null) return first === last;
  return (
    sameComponents(
      [first.translation.x, first.translation.y, first.translation.z],
      [last.translation.x, last.translation.y, last.translation.z],
    ) && maximumScale(first.scale) === maximumScale(last.scale)
  );
}
