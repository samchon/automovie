import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieRigFreedom } from "./IAutoMovieRigFreedom";

/** One turning or sliding axis of a joint. */
export interface IAutoMovieRigAxis extends IAutoMovieRigFreedom {
  /** Id among the axes of the joint. */
  readonly id: string;

  /** Whether it turns, in degrees, or slides, in metres. */
  readonly motion: "turn" | "slide";

  /**
   * Unit direction in the joint's frame, before the later axes. A turn is
   * positive by the right-hand rule.
   */
  readonly direction: IAutoMovieVector3;
}
