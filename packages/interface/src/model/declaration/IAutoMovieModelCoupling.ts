import type { IAutoMovieAffordanceCoupling } from "../IAutoMovieAffordanceCoupling";
import type { IAutoMovieModelCouplingAckermann } from "./IAutoMovieModelCouplingAckermann";
import type { IAutoMovieModelCouplingLevel } from "./IAutoMovieModelCouplingLevel";
import type { IAutoMovieModelCouplingLine } from "./IAutoMovieModelCouplingLine";
import type { IAutoMovieModelCouplingPassing } from "./IAutoMovieModelCouplingPassing";
import type { IAutoMovieModelCouplingPickup } from "./IAutoMovieModelCouplingPickup";
import type { IAutoMovieModelCouplingSliderCrank } from "./IAutoMovieModelCouplingSliderCrank";
import type { IAutoMovieModelCouplingStroke } from "./IAutoMovieModelCouplingStroke";

/**
 * How a declared joint's travel is set from another's: by a ratio or a table, or
 * by the mechanism between them, which the compiled model publishes as a table,
 * or for a `stroke` as a ratio.
 *
 * Of a joint and its leader, the one that states no `travel` takes the range the
 * coupling gives it. An unlimited crank gives none, and a `table` states its own
 * range.
 */
export type IAutoMovieModelCoupling =
  | IAutoMovieAffordanceCoupling
  | IAutoMovieModelCouplingSliderCrank
  | IAutoMovieModelCouplingAckermann
  | IAutoMovieModelCouplingLevel
  | IAutoMovieModelCouplingLine
  | IAutoMovieModelCouplingPassing
  | IAutoMovieModelCouplingPickup
  | IAutoMovieModelCouplingStroke;
