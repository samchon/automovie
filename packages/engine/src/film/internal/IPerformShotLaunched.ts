import {
  IAutoMovieClip,
  IAutoMovieInteractionEvent,
} from "@automovie/interface";

export interface IPerformShotLaunched {
  clips: IAutoMovieClip[];
  events: IAutoMovieInteractionEvent[];
}
