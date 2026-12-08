import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import type { IHumanEyePlacement } from "./IHumanEyePlacement";

/** Neutral gaze frame anchored at the seated eye origin with head orientation. */
export function humanEyeGazeFrame(
  placed: Pick<IHumanEyePlacement, "frames">,
): IAutoMovieHumanSegmentFrame {
  const head: IAutoMovieHumanSegmentFrame | undefined =
    placed.frames.get("head");
  const eye: IAutoMovieHumanSegmentFrame | undefined = placed.frames.get("eye");
  if (head === undefined || eye === undefined)
    throw new Error("eye construction requires head and eye frames");
  return { origin: eye.origin, axes: head.axes };
}
