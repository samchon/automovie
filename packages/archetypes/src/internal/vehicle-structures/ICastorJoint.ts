import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieRigStrength,
} from "@automovie/interface";

/**
 * A castor's fork on its pin, or its wheel on its axle.
 *
 * @template D The family's dimensions.
 * @template Id The model's joint ids.
 */
export interface ICastorJoint<D extends string, Id extends string> {
  /** The joint's id. */
  id: Id;

  /** It turns about the `+Y` of its frame. */
  kind: "hinge";

  /** A fork turns and a wheel rolls without end. */
  endless: true;

  /** Its frame at rest. */
  at: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>;


  /** The radius a wheel rolls on, metres. A fork has none. */
  rollingRadius?: IAutoMovieModelDeclaration.IBind<number, D>;

  /** What drives or holds a wheel: nothing, both ways. A fork states none. */
  strength?: IAutoMovieRigStrength;

  /** The parts that move with it. */
  carries: readonly string[];

  /** The fork's joint, for a wheel in a fork that turns. */
  rides: Id | null;
}
