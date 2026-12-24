import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointTravel,
} from "@automovie/interface";

/**
 * An oar's sweep with its lock, a `wheel`, or its dip or feather, a `hinge`.
 *
 * @template Id The family's joints.
 * @template D The family's dimensions.
 */
export interface IOarJoint<Id extends string, D extends string> {
  /** The joint's id. */
  id: Id;

  /** What it moves about. */
  kind: "wheel" | "hinge";

  /** Its frame at rest. */
  at: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>;

  /** How far it turns from rest, degrees, or where the blade then stands. */
  travel: IAutoMovieModelDeclaration.IBind<number | IAutoMovieModelJointTravel.IEnd, D>;

  /** The parts that move with it. */
  carries: readonly string[];

  /** The joint that carries it; the boat when absent. */
  rides?: Id;
}
