import type { IAutoMovieMotionMovementClothClosure } from "@automovie/interface";

/** Declares the buttons or the zipper of a garment worked by hand. */
export namespace AutoMovieMotionGarmentClosures {
  /**
   * Close or open the closure sites of a garment, one stroke after another.
   *
   * Each stroke names the site or the travel, the hand that grips, the hand that
   * braces, and the film seconds it takes. Zipper teeth follow the order of
   * `sites` from the lower stop, and the garment is open before the first
   * stroke. A release lets both hands go and keeps the engaged sites engaged.
   *
   * @param props The garment, who works it, its closure sites and mechanism, and
   *   the strokes.
   * @returns The closures' movement.
   */
  export function prepare(
    props: Omit<IAutoMovieMotionMovementClothClosure, "type">,
  ): IAutoMovieMotionMovementClothClosure {
    return { type: "clothClosure", ...props };
  }
}
