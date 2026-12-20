import type { IAutoMovieIndexedSoftCloth } from "../../../soft/IAutoMovieIndexedSoftCloth";
import type { IAutoMovieMotionGarmentFit } from "./IAutoMovieMotionGarmentFit";

/** Cloth that hangs from a moving body and swings with it. */
export interface IAutoMovieMotionMovementClothFollow {
  /** The followed body. */
  readonly type: "clothFollow";

  /**
   * Rest garment with its mass, solver and colliders.
   *
   * Attachments hold the particles at wearer bones.
   */
  readonly cloth: IAutoMovieIndexedSoftCloth | IAutoMovieMotionGarmentFit;

  /** The subject whose displayed body the cloth follows and rests on. */
  readonly wearer: string;
}

export namespace IAutoMovieMotionMovementClothFollow {
  export interface IBand {
    readonly joint: string;
    /** Distance below the layer origin in wearer metres. */
    readonly depth: number;
  }
}
