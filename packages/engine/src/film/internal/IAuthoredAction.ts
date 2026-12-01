import { IAutoMovieActionCall } from "@automovie/interface";

/** An action call and its position in the authored action list. */
export interface IAuthoredAction {
  action: IAutoMovieActionCall;
  index: number;
}
