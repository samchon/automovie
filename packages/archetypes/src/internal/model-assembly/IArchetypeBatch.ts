import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

/** Finite selections for one admitted immutable edit. Omitted output families do no work. */
export interface IArchetypeBatch<Id extends string> {
  readonly model?: true;
  readonly properties?: true;
  readonly centerOfMass?: true;
  readonly totalMass?: true;
  /** One result per distinct part, in first-use order. */
  readonly parts?: readonly string[];
  /** One result per distinct contact, in first-use order. */
  readonly contacts?: readonly Id[];
  /** Each selected site has an independent mutable transform. */
  readonly sites?: readonly AutoMovieArchetype.IRequest<Id, "site">[];
}
