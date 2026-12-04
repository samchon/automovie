import type { IAutoMoviePose, IAutoMovieResolvedBones } from "@automovie/interface";
import type { IHumanFrame } from "../../../perform/internal/IHumanFrame";

/** The selected pose and demanded data sampled for one person. */
export interface IPersonSample {
  frame?: IHumanFrame;
  readonly pose?: IAutoMoviePose;
  readonly bones?: IAutoMovieResolvedBones;
  carrierBones?: IAutoMovieResolvedBones[];
}
