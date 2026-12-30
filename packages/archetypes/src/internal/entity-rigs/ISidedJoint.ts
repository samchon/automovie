import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigRange,
} from "@automovie/interface";

/** What a mirror reads of a joint, whatever its kind. */
export interface ISidedJoint<Dimension extends string> {
  /** Its id. */
  readonly id: string;

  /** What it is. Only a `ball` has the two axes below. */
  readonly kind: string;

  /** The same condition that selects this joint in the model. */
  readonly enabled?: IAutoMovieModelDeclaration.IExpression<Dimension>;

  /** The joint that carries it, or none for the root. */
  readonly rides?: string | null;

  /** How far a ball swings aside. Any way where it is absent. */
  readonly abduction?: IAutoMovieModelDeclaration.IBind<IAutoMovieRigRange, Dimension>;

  /** How far a ball twists. Any way where it is absent. */
  readonly twist?: IAutoMovieModelDeclaration.IBind<IAutoMovieRigRange, Dimension>;
}
