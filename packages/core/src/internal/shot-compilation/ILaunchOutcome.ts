import {
  IAutoMovieClip,
  IAutoMovieInteractionEvent,
} from "@automovie/interface";

/** The clips and interaction events a shot's launches compile. */
export interface ILaunchOutcome {
  clips: IAutoMovieClip[];
  events: IAutoMovieInteractionEvent[];
}
