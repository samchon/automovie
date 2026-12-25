import type { IAutoMovieRenderTarget } from "../scene/IAutoMovieRenderTarget";
import type { IAutoMovieRenderTargetDrift } from "../scene/IAutoMovieRenderTargetDrift";

/** Data and callback contracts shared by the CompareRenderTarget operations. */
export namespace IAutoMovieCompareRenderTarget {
  /**
   * Tell whether what was measured on one target still holds on another.
   *
   * A measurement belongs to one renderer that draws given bytes at a given size.
   * Each field in which the two targets differ is named.
   */
  export interface IProps {
    /** The target that was measured. */
    reported: IAutoMovieRenderTarget;
    /** The target a consumer is about to render with. */
    current: IAutoMovieRenderTarget;
  }

  /**
   * Tell whether what was measured on one target still holds on another.
   *
   * A measurement belongs to one renderer that draws given bytes at a given size.
   * Each field in which the two targets differ is named.
   */
  export interface IResult {
    /** Whether both are the same target. */
    fresh: boolean;
    /** Every differing field, ascending; empty when fresh. */
    drift: IAutoMovieRenderTargetDrift[];
  }
}
