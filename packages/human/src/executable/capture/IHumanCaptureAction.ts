import type {
  IAutoMovieHumanJawPose,
  IAutoMovieHumanTonguePose,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieMotionSample,
} from "@automovie/interface";

/** One authored input shared by every view of the same instant. */
export interface IHumanCaptureAction {
  readonly name: string;
  readonly sample: IAutoMovieMotionSample;
  /** Requested excursions before conversion to the prepared rig. */
  readonly jaw?: IAutoMovieHumanJawPose;
  readonly tongue?: IAutoMovieHumanTonguePose;
  readonly visemes?: IAutoMovieHumanVisemeWeights;
  /** An undriven shape outside the expression and speech vocabularies. */
  readonly target?: string;
}
