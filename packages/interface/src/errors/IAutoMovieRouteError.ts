import type { IAutoMovieBuiltRoute } from "../architecture/IAutoMovieBuiltRoute";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieBuiltRouteCramped } from "./IAutoMovieBuiltRouteCramped";
import type { IAutoMovieBuiltRouteLowHeadroom } from "./IAutoMovieBuiltRouteLowHeadroom";
import type { IAutoMovieBuiltRouteOffFloor } from "./IAutoMovieBuiltRouteOffFloor";
import type { IAutoMovieBuiltRouteUnreachable } from "./IAutoMovieBuiltRouteUnreachable";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** A finding that prevents a route from fitting or reaching its destination. */
export type IAutoMovieRouteError =
  | IAutoMovieBuiltRouteCramped
  | IAutoMovieBuiltRouteLowHeadroom
  | IAutoMovieBuiltRouteOffFloor
  | IAutoMovieBuiltRouteUnreachable
  | IAutoMovieBuiltRoute.IUnavailableEndpoint
  | IAutoMovieRouteError.INavigationOffFloor
  | IAutoMovieRouteError.INavigationUnreachable;

export namespace IAutoMovieRouteError {
  /** A supplied endpoint lies off the prepared navigation mesh. */
  export interface INavigationOffFloor
    extends IAutoMovieErrorBase<"route", "offFloor"> {
    readonly end: "from" | "to";
    readonly value: IAutoMovieVector3;
  }

  /** The prepared navigation mesh cannot reach the requested endpoint. */
  export interface INavigationUnreachable
    extends IAutoMovieErrorBase<"route", "unreachable"> {
    readonly end: "from" | "to";
    readonly value: IAutoMovieVector3;
  }
}
