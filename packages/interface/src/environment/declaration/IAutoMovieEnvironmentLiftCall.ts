import type { IAutoMovieModelDeclaration } from "../../model";
import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";

/**
 * The plate that calls the car, on the landing's side of the front wall.
 *
 * @todo Waits for the engine to drive the joints of any model by a schedule of
 *   targets. Then a jointed model with its schedule replaces this type.
 */
export interface IAutoMovieEnvironmentLiftCall {
  /** The plate, its back at the origin and its front along `+Z`. */
  model: IAutoMovieEnvironmentModelSource;

  /** Id of the joint or site a finger presses. */
  press: string;

  /**
   * Along `+X` from the doors' middle, metres.
   *
   * When absent, the plate's middle stands midway between the doors' frame and
   * the front wall's `+X` end, where pascalorg/editor places its landing call
   * panel. A lift with no shaft must state it.
   */
  x?: number;

  /**
   * Height above the landing's floor in metres.
   *
   * Resolve a dimension in the plate's draw. Refuse a missing or non-length dimension.
   */
  y: number | Pick<IAutoMovieModelDeclaration.IQuantity, "dimension">;
}
