import type { IAutoMovieHumanF1Placement } from "@automovie/interface";
import { AutoMovieHumanF1Placing } from "../../../generation/AutoMovieHumanF1Placing";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

export const REFERENCE: IAutoMovieHumanF1Placement.IFrames = AutoMovieHumanSegmentFrame.world(
  AutoMovieHumanF1Placing.CHAIN,
  (): undefined => undefined,
);
