import type { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

import type { ICoverSide } from "./ICoverSide";

/** What can bear another surface: its sides, of which one has to bear all of it. */
export interface ICoverSurface {
  /** At least one. */
  readonly sides: readonly ICoverSide[];

  /** A ball around all of them, in the axes of the link. */
  readonly ball: AutoMoviePhysicsClearanceProof.IBall;
}
