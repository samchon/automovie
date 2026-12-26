import type {
  IAutoMovieModelConnection,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";

/** What one group of an aircraft's parts adds to the model. */
export interface IAircraftPieces {
  /** Its parts. */
  parts: Node<IAutoMovieModelElement>[];

  /** Built-in joins among its parts. */
  fits?: Node<IAutoMovieModelFit>[];

  /** What places them. */
  connections: Node<IAutoMovieModelConnection>[];

  /** What moves them. */
  joints: Node<IAutoMovieModelJoint<AutoMovieArchetypeAircraft.Affordance>>[];

  /** What ties those of them that go with another one. */
  couplings: Node<IAutoMovieModelCoupling>[];

  /** Where a person holds or meets them. */
  sites: Node<IAutoMovieModelSite<AutoMovieArchetypeAircraft.Affordance>>[];
}

type Node<Value> = IAutoMovieModelDeclaration.INode<
  Value,
  AutoMovieArchetypeAircraft.Dimension
>;
