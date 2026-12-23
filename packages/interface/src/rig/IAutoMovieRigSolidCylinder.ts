import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";

/** A right cylinder about its own `+Y`, flat at both ends. */
export interface IAutoMovieRigSolidCylinder {
  /** The variant. */
  readonly kind: "cylinder";

  /** Id among the solids of the rig. */
  readonly id: string;

  /** Id of a material of the rig. */
  readonly material: string;

  /** Placement in the link. */
  readonly transform: IAutoMovieRigidTransform;

  /**
   * Metres.
   *
   * @exclusiveMinimum 0
   */
  readonly radius: number;

  /**
   * Half of its length, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly halfLength: number;
}
