import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";

/** What a ship's helm, oars, rig or house adds to its declaration. */
export type ShipFittings = Pick<
  IAutoMovieModelDeclaration<
    AutoMovieArchetypeScenicShip.Affordance,
    AutoMovieArchetypeScenicShip.Dimension
  >,
  "parts" | "fits" | "connections" | "joints" | "relations" | "sites" | "repeats"
>;
