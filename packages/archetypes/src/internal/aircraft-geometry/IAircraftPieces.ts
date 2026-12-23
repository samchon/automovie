import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";

type Node<Value> = IAutoMovieModelDeclaration.INode<
  Value,
  AutoMovieArchetypeAircraft.Dimension
>;

/** A length of an aircraft, stated or built from its dimensions. */
export type AircraftLength = IAutoMovieModelDeclaration.IBind<
  number,
  AutoMovieArchetypeAircraft.Dimension
>;

/** What one group of an aircraft's parts adds to the model. */
export interface IAircraftPieces {
  /** Its parts. */
  parts: Node<IAutoMovieModelElement>[];

  /** What places them. */
  connections: Node<IAutoMovieModelConnection>[];

  /** What moves them. */
  joints: Node<IAutoMovieModelJoint<AutoMovieArchetypeAircraft.Affordance>>[];

  /** Where a person holds or meets them. */
  sites: Node<IAutoMovieModelSite<AutoMovieArchetypeAircraft.Affordance>>[];
}
