import type { IAutoMovieMotionMovementClothDressing } from "@automovie/interface";

/** Declares the custody of a soft garment through two cuff passages and removal. */
export namespace AutoMovieMotionGarmentDressing {
  /**
   * Hand a shirt or trousers from hanger to grip to wearer and back.
   *
   * Each holder names the particle it holds, where it holds it and the film
   * seconds it has the cloth. Each passage names the limb, the opening and the
   * film seconds it reaches, crosses and clears it.
   *
   * @param props The garment, its holders in order and its passages.
   * @returns The garment's movement.
   */
  export function prepare(
    props: Omit<IAutoMovieMotionMovementClothDressing, "type">,
  ): IAutoMovieMotionMovementClothDressing {
    return { type: "clothDressing", ...props };
  }
}
