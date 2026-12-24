import type { IAutoMovieVector2 } from "../../../geometry/primitive/IAutoMovieVector2";

/**
 * A cut made in a worn garment during the performance. The cloth comes apart along it for
 * the rest of the take, and each piece then moves on its own. The new edges are rims named
 * `cut/` and the cut's id. The performance refuses a cut that never meets the cloth.
 */
export type IAutoMovieMotionGarmentCut =
  | IAutoMovieMotionGarmentCut.ILine
  | IAutoMovieMotionGarmentCut.IBlade;
export namespace IAutoMovieMotionGarmentCut {
  /** A cut along a drawn line of the flat pattern, at an even speed. */
  export interface ILine extends IBase<"line"> {
    /** Panel of the garment's cut. */
    readonly panel: string;
    /** Points of the line in the panel's own metres, two or more. */
    readonly points: readonly IAutoMovieVector2[];
  }

  /**
   * A cut wherever the straight edge of a prop passes through the cloth, in every layer of
   * this garment that it passes through.
   */
  export interface IBlade extends IBase<"blade"> {
    /** The prop that cuts. */
    readonly prop: string;
    /** Sites of the prop at the two ends of its edge. */
    readonly from: string;
    readonly to: string;
  }

  interface IBase<Type extends string> {
    readonly type: Type;
    /** Its name among the garment's cuts. */
    readonly id: string;
    /** Film seconds at which it begins and ends. */
    readonly start: number;
    readonly end: number;
  }
}
