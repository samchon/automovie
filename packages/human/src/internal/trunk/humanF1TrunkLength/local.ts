import type { AutoMovieVector3Tuple, IAutoMovieHumanF1Placement, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { map } from "./map";
import { lag } from "./lag";

export function local(
  name: string,
  local: AutoMovieVector3Tuple,
  chain: readonly IAutoMovieHumanSegmentJoint[],
): AutoMovieVector3Tuple {
  const frames: IAutoMovieHumanF1Placement.IFrames = AutoMovieHumanF1Placement.frames(
    undefined,
    chain,
  );
  const m: AutoMovieHumanPathRuns.IMap = map(frames);
  return m === AutoMovieHumanPathRuns.identity
    ? local
    : AutoMovieHumanSegmentFrame.add(
        local,
        lag(frames, m, AutoMovieHumanF1Placement.point(name)),
      );
}
