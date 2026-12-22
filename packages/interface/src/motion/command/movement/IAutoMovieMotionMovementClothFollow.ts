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
    /** Wearer joint that carries the fitted garment over to the performer. */
    readonly joint: string;
    /**
     * Distance below the layer origin in wearer metres, down to which the joint
     * holds the cloth. Absent: the joint holds nothing, and the garment stays on
     * the body by its fit alone, as a waistband slides over the hips in a squat.
     */
    readonly depth?: number;
  }
}
