import type {
  IAutoMovieModelConnection,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelRelation,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";

/** One group of a gate's parts with what places, moves and bounds them. */
export interface ITurnstileAssembly {
  parts: readonly Node<IAutoMovieModelElement>[];
  connections: readonly Node<IAutoMovieModelConnection>[];
  fits: readonly Node<IAutoMovieModelFit>[];
  joints: readonly Node<IAutoMovieModelJoint<Affordance>>[];
  sites: readonly Node<IAutoMovieModelSite<Affordance>>[];
  constraints: readonly IAutoMovieModelConstraint<Dimension>[];
  relations: readonly Node<IAutoMovieModelRelation<Affordance>>[];
}
type Dimension = AutoMovieArchetypeTurnstile.Dimension;
type Affordance = AutoMovieArchetypeTurnstile.Affordance;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
