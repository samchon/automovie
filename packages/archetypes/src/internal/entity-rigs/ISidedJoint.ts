import type {
  IAutoMovieAngleRange,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

/** What a mirror reads of a joint, whatever its kind. */
export interface ISidedJoint {
  /** Its id. */
  readonly id: string;

  /** What it is. Only a `ball` has the two axes below. */
  readonly kind: string;

  /** The joint that carries it, or none for the root. */
  readonly rides?: string | null;

  /** How far a ball swings aside. Any way where it is absent. */
  readonly abduction?: IAutoMovieModelDeclaration.IBind<IAutoMovieAngleRange, string>;

  /** How far a ball twists. Any way where it is absent. */
  readonly twist?: IAutoMovieModelDeclaration.IBind<IAutoMovieAngleRange, string>;
}
