import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IRoller } from "./IRoller";

/** What of one body follows from rolling while a relation holds. */
export interface IRollingLead {
  /** The relation. */
  readonly roller: IRoller;

  /** Whether the body carries the round side, and not the flat one. */
  readonly round: boolean;

  /** Coordinates that nothing else states. */
  readonly coordinates: readonly number[];

  /** Whether its root may be shifted along the plane. */
  readonly shifts: boolean;

  /** Whether its root may be turned. */
  readonly turns: boolean;

  /** The point of its root about which it is turned, metres in the axes of the root. */
  readonly pivot: IAutoMovieVector3;
}
