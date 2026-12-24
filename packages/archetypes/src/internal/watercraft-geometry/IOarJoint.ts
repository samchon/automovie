import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointTravel,
} from "@automovie/interface";

/**
 * An oar's sweep with its lock, its dip or its feather.
 *
 * @template Id The family's joints.
 * @template D The family's dimensions.
 */
export interface IOarJoint<Id extends string, D extends string> {
  /** The joint's id. */
  id: Id;

  /** It turns about the `+Y` of its frame. */
  kind: "hinge";

  /** Its frame at rest. */
  at: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>;

  /** How far it turns from rest, degrees, or where the blade then stands. */
  travel: IAutoMovieModelDeclaration.IBind<number | IAutoMovieModelJointTravel.IEnd, D>;

  /** How far it turns the other way, degrees. Absent, it does not. */
  reverse?: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The parts that move with it. */
  carries: readonly string[];

  /** The joint that carries it; the boat when absent. */
  rides?: Id;
}
