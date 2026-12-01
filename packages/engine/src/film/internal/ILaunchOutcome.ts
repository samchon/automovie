import {
  IAutoMovieClip,
  IAutoMovieInteractionEvent,
} from "@automovie/interface";

/** The clips and interaction events a shot's launches compile. */
export interface IPerformShotLaunched {
  clips: IAutoMovieClip[];
  events: IAutoMovieInteractionEvent[];
}
