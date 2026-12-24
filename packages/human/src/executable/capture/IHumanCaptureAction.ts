import type {
  IAutoMovieHumanJawPose,
  IAutoMovieHumanTonguePose,
  IAutoMovieMotionSample,
} from "@automovie/interface";

/** One authored input shared by every view of the same instant. */
export interface IHumanCaptureAction {
  readonly name: string;
  readonly sample: IAutoMovieMotionSample;
  /** Requested excursions before conversion to the prepared rig. */
  readonly jaw?: IAutoMovieHumanJawPose;
  readonly tongue?: IAutoMovieHumanTonguePose;
  /** An undriven shape outside the expression vocabulary. */
  readonly target?: string;
}
