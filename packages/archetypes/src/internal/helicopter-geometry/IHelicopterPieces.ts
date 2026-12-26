import type {
  IAutoMovieModelConnection,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";

/** What one group of a helicopter's parts adds to the model. */
export interface IHelicopterPieces {
  /** Its parts. */
  parts: Node<IAutoMovieModelElement>[];

  /** Built-in joins among its parts. */
  fits?: Node<IAutoMovieModelFit>[];

  /** What places them. */
  connections: Node<IAutoMovieModelConnection>[];

  /** What moves them. */
  joints: Node<IAutoMovieModelJoint<AutoMovieArchetypeHelicopter.Affordance>>[];

  /** What ties those of them that go with another one. */
  couplings: Node<IAutoMovieModelCoupling>[];

  /** Where a person holds or meets them. */
  sites: Node<IAutoMovieModelSite<AutoMovieArchetypeHelicopter.Affordance>>[];

  /** What those of them show in high detail that are more than a box or a bar. */
  drawings?: () => readonly Node<IAutoMovieModelDrawing>[];
}

type Node<Value> = IAutoMovieModelDeclaration.INode<
  Value,
  AutoMovieArchetypeHelicopter.Dimension
>;
