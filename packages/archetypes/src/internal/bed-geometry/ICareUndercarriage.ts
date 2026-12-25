import type {
  IAutoMovieModelConnection,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieRigChannel,
} from "@automovie/interface";

import type { IBedInputs } from "./IBedInputs";


/** The undercarriage of a care bed, for the declaration to spread. */
export interface ICareUndercarriage {
  /** Wheels, forks, chassis and columns. */
  parts: Node<IAutoMovieModelElement>[];

  /** How deep each fork is let into its mount. */
  fits: Node<IAutoMovieModelFit>[];

  /** Where the chassis and the columns stand. */
  connections: Node<IAutoMovieModelConnection>[];

  /** The lift, its middle stage and each caster's swivel and roll. */
  joints: Node<IAutoMovieModelJoint<IBedInputs.CareJoint>>[];

  /** The brake. */
  channels: IAutoMovieRigChannel[];

  /** The middle stage with the lift, and what the brake holds on each caster. */
  couplings: Node<IAutoMovieModelCoupling>[];
}
type Dimension = IBedInputs.Dimension;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
