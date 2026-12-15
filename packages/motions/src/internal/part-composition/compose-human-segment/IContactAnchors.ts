import type {
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/** Open contact swivels are applied after the carried arms under the overlay. */
export interface IContactAnchors extends IAutoMovieMotionHumanComposed.IAnchors {
  contact?: IAutoMovieMotionHumanResolveHumanPosture.INear;
}
