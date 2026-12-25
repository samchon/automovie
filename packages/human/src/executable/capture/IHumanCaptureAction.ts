import type { IAutoMovieHumanTonguePose, IAutoMovieRigPose } from "@automovie/interface";

import type { IAutoMovieHumanJawPose } from "../../typings/IAutoMovieHumanJawPose";

/** One authored input shared by every view of the same instant. */
export interface IHumanCaptureAction {
  readonly name: string;

  /** The pose of the skin's rig. The channels of the face and the shapes without one stand in it too. */
  readonly pose: IAutoMovieRigPose;

  /** Requested excursions before conversion to the prepared rig. */
  readonly jaw?: IAutoMovieHumanJawPose;
  readonly tongue?: IAutoMovieHumanTonguePose;
}
