import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";

/** One round rod of a field implement. */
export interface IStageImplementRod extends Omit<
  IAutoMovieModelElement,
  "shape" | "mass"
> {
  /** Radius in metres, of the lower end where the rod tapers. */
  radius: Bind;

  /** Radius of the upper end of a tapering rod in metres; absent on a straight one. */
  top?: Bind;

  /** Length along the implement in metres. */
  height: Bind;

  /** Measured mass of the rod, kilograms, where it has one of its own. */
  mass?: Bind;
}

type Bind = IAutoMovieModelDeclaration.IBind<number, LongImplementDrawDimension>;
