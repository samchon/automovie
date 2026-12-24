import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieRigBreaking } from "./IAutoMovieRigBreaking";
import type { IAutoMovieRigJointMotion } from "./IAutoMovieRigJointMotion";

/** The connection between a link and its parent. */
export interface IAutoMovieRigJoint {
  /** Id among joints, shares and channels. */
  readonly id: string;

  /** The link that carries it. */
  readonly parent: string;

  /** The link that it moves. */
  readonly child: string;

  /**
   * The child's frame in the parent when every coordinate is 0. Axes of the
   * joint are stated in this frame.
   */
  readonly frame: IAutoMovieRigidTransform;

  /** How the child moves. */
  readonly motion: IAutoMovieRigJointMotion;

  /**
   * What it bears before the child comes off for good, with what hangs on it. It is read
   * while the joint belongs to a loose part of the type `joints`, because the load of a
   * joint is solved there. A joint that does not move is then a bond between two pieces.
   * Absent, it never parts by a load.
   */
  readonly breaks?: IAutoMovieRigBreaking;
}
