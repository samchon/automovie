import type { AutoMovieVector3Tuple, IAutoMovieHumanF1Placement, IAutoMovieHumanF1SegmentLengths, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanF1SegmentLengths } from "../../../generation/AutoMovieHumanF1SegmentLengths";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { local } from "./local";
import { placed } from "./placed";

export function path(
  family: string,
  fields: IAutoMovieHumanF1SegmentLengths.IFields = AutoMovieHumanF1SegmentLengths.F1,
  chain: readonly IAutoMovieHumanSegmentJoint[] = AutoMovieHumanF1SegmentLengths.chain(
    fields,
  ),
  pose?: IAutoMovieHumanF1Placement.IPose,
): AutoMovieVector3Tuple[] {
  const names: string[] | undefined = AutoMovieHumanF1Placing.PATHS[family];
  if (names === undefined) throw new Error("f1 has no path for " + family);
  const frames: IAutoMovieHumanF1Placement.IFrames = AutoMovieHumanF1Placement.frames(
    pose,
    chain,
  );
  return names.map((name: string): AutoMovieVector3Tuple =>
    AutoMovieHumanSegmentFrame.toWorld(
      AutoMovieHumanF1Placement.frame(placed(name).frame, frames),
      local(name, fields, chain),
    ),
  );
}
