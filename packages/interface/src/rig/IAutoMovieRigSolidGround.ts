import type { IAutoMovieEnvironmentGroundGeometry } from "../environment/IAutoMovieEnvironmentGroundGeometry";

/** A bounded ground given by a height rule. */
export interface IAutoMovieRigSolidGround {
  /** The variant. */
  readonly kind: "terrain";

  /** Id among the solids of the rig. */
  readonly id: string;

  /** Id of a material of the rig. */
  readonly material: string;

  /**
   * The ground, stated in world metres. The link that owns it never moves, and
   * a rig that joins it to a moving link is refused.
   */
  readonly ground: IAutoMovieEnvironmentGroundGeometry;
}
