import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IFloorRest } from "./IFloorRest";

/** One declared stage of a floor route, bound to its clock and its rest. */
export interface IFloorStage {
  /** Film second at which the body arrives. */
  readonly second: number;
  readonly rest: IFloorRest;

  /** The knee that lands before the other one. */
  readonly lead?: AutoMovieHumanSide;

  /** Palms that land on the way and are no part of the rest. */
  readonly palms: readonly AutoMovieHumanSide[];

  /** Whether the body may fall into the rest. */
  readonly free: boolean;
}
