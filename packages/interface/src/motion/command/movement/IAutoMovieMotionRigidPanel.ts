import type { IAutoMovieModelAnchor } from "../../../model/declaration/IAutoMovieModelAnchor";
import type { IAutoMovieIndexedSoftCloth } from "../../../soft/IAutoMovieIndexedSoftCloth";

/**
 * Read dimensions, placement and areal mass from a textile part.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionRigidPanel {
  readonly type: "panel";
  readonly prop: string;
  readonly part: IAutoMovieModelAnchor.IPart;
  /**
   * Particle count along the local X axis.
   *
   * @minimum 2
   * @multipleOf 1
   */
  readonly columns: number;
  /**
   * Particle count along the local Z axis.
   *
   * @minimum 2
   * @multipleOf 1
   */
  readonly rows: number;
  /** The compiler obtains the required step count from the declared time span. */
  readonly solver: Omit<IAutoMovieIndexedSoftCloth.ISolver, "maxSteps">;
}
