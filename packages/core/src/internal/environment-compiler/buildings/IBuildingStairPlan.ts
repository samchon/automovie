import type {
  IAutoMovieEnvironmentRoomReference,
  IAutoMoviePlanarPoint,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IEnvironmentFlight } from "../IEnvironmentFlight";

/** A flight between two storeys that fits them. */
export interface IBuildingStairPlan {
  /** Its id. */
  readonly id: string;

  /** The room at its foot. */
  readonly from: IAutoMovieEnvironmentRoomReference;

  /** The room at its head. */
  readonly to: IAutoMovieEnvironmentRoomReference;

  /** Its foot on the lower floor, `+Z` up the flight, in the building. */
  readonly foot: IAutoMovieTransform;

  /** Its head on the upper floor, with the same direction. */
  readonly head: IAutoMovieTransform;

  /** Its clear width, metres. */
  readonly width: number;

  /** Its steps. */
  readonly flight: IEnvironmentFlight;

  /** Least height above a step, metres. */
  readonly clearance: number;

  /** The ring of all its steps on the plan. */
  readonly plan: readonly IAutoMoviePlanarPoint[];

  /** The part of that ring cut through the slabs between the storeys. */
  readonly cut: readonly IAutoMoviePlanarPoint[];
}
