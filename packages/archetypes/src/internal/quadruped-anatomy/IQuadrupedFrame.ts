import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** Where a four-legged animal's limbs hang, metres. */
export interface IQuadrupedFrame {
  /** From the hip joints to the shoulders along the trunk. */
  trunk: IAutoMovieModelDeclaration.IBind<number, string>;

  /** From the median plane to each limb's sagittal plane. */
  track: IAutoMovieModelDeclaration.IBind<number, string>;
}
