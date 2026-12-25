import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieRigChannel,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";

/** The undercarriage of a care bed, for the declaration to spread. */
export interface ICareUndercarriage {
  /** Wheels, forks, chassis and columns. */
  parts: Node<IAutoMovieModelElement>[];

  /** How deep each fork is let into its mount. */
  fits: Node<IAutoMovieModelFit>[];

  /** Where the chassis and the columns stand. */
  connections: Node<IAutoMovieModelConnection>[];

  /** The lift, its middle stage and each caster's swivel and roll. */
  joints: Node<IAutoMovieModelJoint<AutoMovieArchetypeBed.CareJoint>>[];

  /** The brake. */
  channels: IAutoMovieRigChannel[];

  /** What the brake holds on each caster. */
  couplings: Node<IAutoMovieRigCoupling>[];
}
type Dimension = AutoMovieArchetypeBed.Dimension;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
