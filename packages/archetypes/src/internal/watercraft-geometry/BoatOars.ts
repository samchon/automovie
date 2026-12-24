import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelVehicle,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/** The oars' share of a boat's declaration. */
export interface BoatOars
  extends Pick<
    IAutoMovieModelDeclaration<
      AutoMovieArchetypeBoat.Affordance,
      AutoMovieArchetypeBoat.Dimension
    >,
    "parts" | "connections" | "joints" | "sites"
  > {
  /** Who pulls them. */
  rowers?: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelVehicle.IRower<
      AutoMovieArchetypeBoat.Affordance,
      AutoMovieArchetypeBoat.Dimension
    >,
    AutoMovieArchetypeBoat.Dimension
  >[];
}
