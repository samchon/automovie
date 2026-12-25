import type {
  IAutoMovieModelConnection,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCableMachine } from "../../models/gym/AutoMovieArchetypeCableMachine";

/** What one column, or the seat before it, adds to a cable machine. */
export interface ICableMachineForm {
  readonly parts: readonly ICableMachineForm.Node<IAutoMovieModelElement>[];
  readonly connections: readonly ICableMachineForm.Node<IAutoMovieModelConnection>[];
  readonly fits: readonly ICableMachineForm.Node<IAutoMovieModelFit>[];
  readonly joints: readonly ICableMachineForm.Node<
    IAutoMovieModelJoint<AutoMovieArchetypeCableMachine.Affordance>
  >[];
  readonly couplings: readonly ICableMachineForm.Node<IAutoMovieModelCoupling>[];
  readonly lines: readonly ICableMachineForm.Node<IAutoMovieModelLine>[];
  readonly sites: readonly ICableMachineForm.Node<
    IAutoMovieModelSite<AutoMovieArchetypeCableMachine.Affordance>
  >[];
}

export namespace ICableMachineForm {
  /** A declared value whose numbers may name the machine's dimensions. */
  export type Node<Value> = IAutoMovieModelDeclaration.INode<
    Value, AutoMovieArchetypeCableMachine.Dimension
  >;
}
