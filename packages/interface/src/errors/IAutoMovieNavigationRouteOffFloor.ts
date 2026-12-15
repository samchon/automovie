import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** A supplied endpoint lies off the prepared navigation mesh. */
export interface IAutoMovieNavigationRouteOffFloor extends IAutoMovieErrorBase<
  "route",
  "offFloor"
> {
  readonly end: "from" | "to";
  readonly value: IAutoMovieVector3;
}
