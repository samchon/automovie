import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { preparePlacedHumanBoneDemand } from "./preparePlacedHumanBoneDemand";

/** A placement reader can bind a journal's fixed demand to its own live display. */
export interface IPlacedHumanPerformerReader extends IAutoMovieMotionHumanPerformerReader {
  prepareBones(
    requested?: readonly AutoMovieHumanoidBone[],
    demand?: ReturnType<typeof preparePlacedHumanBoneDemand>,
  ): (t: number) => IAutoMovieResolvedBones;
}
