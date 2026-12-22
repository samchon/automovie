import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IGaitEvent } from "./IGaitEvent";
import type { IGaitMotion } from "./IGaitMotion";
import type { IStanceSole } from "./IStanceSole";

/** Where the plans of one performer want the root and both feet, on the film's clock. */
export interface IStanceReference {
  /** Every bearing interval, ordered by its start. */
  contacts: readonly Reader.IContact[];

  /** The root, held at its ends outside the plans. */
  root: (second: number, side?: "left" | "right") => IGaitMotion;

  /** A foot at any instant, in the air as well. */
  foot: (side: AutoMovieHumanSide, second: number, limit?: "left" | "right") => IStanceSole;

  /** The plans' named instants, ordered by time. */
  events: readonly IGaitEvent[];

  /** The seconds at which a derivative may break, ascending. */
  keys: readonly number[];
}
