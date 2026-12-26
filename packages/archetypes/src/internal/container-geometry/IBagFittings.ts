import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";

/** What a bag has besides its body. */
export interface IBagFittings {
  /** Handles, straps, walls, wheels and zips. */
  parts: readonly Node<IAutoMovieModelElement>[];

  /** Where the fittings meet the body and each other. */
  connections: readonly Node<IAutoMovieModelConnection>[];

  /** What turns or slides. */
  joints: readonly Node<IAutoMovieModelJoint<Affordance>>[];

  /** Overlapping joins declared by the fittings. */
  fits?: readonly Node<IAutoMovieModelFit>[];

  /** The places a hand, a wearer or a load takes. */
  sites: readonly Node<IAutoMovieModelSite<Affordance>>[];

  /** Those of one side, each with its counterpart on the other. */
  pairs?: readonly (readonly [Affordance, Affordance])[];
}
type Affordance = AutoMovieArchetypeBag.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<
  Value,
  AutoMovieArchetypeBag.Dimension
>;
