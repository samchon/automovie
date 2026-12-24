import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/** A pair of oarlocks across the boat from each other. */
export interface IBoatOarStation {
  /**
   * The thwart the pair is pulled from, which its ids end with; empty for the one
   * rower who pulls both oars.
   */
  bench: "" | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

  /** The locks' place along the boat, metres ahead of its middle. */
  at: IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeBoat.Dimension>;
}
