import type { IAutoMovieSolidBody } from "./IAutoMovieSolidBody";

/** A new face merged into the body. */
export interface IAutoMovieSolidBodyMergeFace {
  /** Discriminator of a new face. */
  type: "face";

  /** The new face. */
  face: IAutoMovieSolidBody.IFaceInput;
}
