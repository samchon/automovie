import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";

/** What a ship's helm, oars, rig or house adds to its declaration. */
export type ShipFittings = Pick<
  IAutoMovieModelDeclaration<
    AutoMovieArchetypeScenicShip.Affordance,
    AutoMovieArchetypeScenicShip.Dimension
  >,
  "groups" | "parts" | "fits" | "connections" | "joints" | "relations" | "sites" | "repeats"
> & {
  /** What its parts show in high detail where a share of their cell cannot tell it. */
  readonly drawings?: () => readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelDrawing, AutoMovieArchetypeScenicShip.Dimension
  >[];

  /** What ties those of its joints that go with another one. */
  readonly couplings?: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelCoupling, AutoMovieArchetypeScenicShip.Dimension
  >[];
};
