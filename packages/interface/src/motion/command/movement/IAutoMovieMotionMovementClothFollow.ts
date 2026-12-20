import type { IAutoMovieIndexedSoftCloth } from "../../../soft/IAutoMovieIndexedSoftCloth";
import type { IAutoMovieMotionGarmentLayer } from "./IAutoMovieMotionGarmentLayer";

/** Cloth that hangs from a moving body and swings with it. */
export interface IAutoMovieMotionMovementClothFollow {
  /** The followed body. */
  readonly type: "clothFollow";

  /**
   * The garment at rest with its mass, solver and colliders. Its anchors are
   * the attachments: the particles held at the wearer's bones.
   */
  readonly cloth: IAutoMovieIndexedSoftCloth | IAutoMovieMotionMovementClothFollow.IFit;

  /** The subject whose displayed body the cloth follows and rests on. */
  readonly wearer: string;
}

export namespace IAutoMovieMotionMovementClothFollow {
  /** Prepare the rest mesh, masses and support offsets once on this wearer. */
  export interface IFit extends IAutoMovieMotionGarmentLayer {
    /** Bind material at or above the layer origin minus this depth in wearer metres. */
    readonly band: IAutoMovieMotionMovementClothFollow.IBand;
    /** Use the layer's fabric for compliance. Refuse a law without evidence. */
    readonly solver: Omit<IAutoMovieIndexedSoftCloth.ISolver, "stretchCompliance" | "dihedralCompliance">;
    readonly colliders: IAutoMovieIndexedSoftCloth["colliders"];
    readonly selfCollision: boolean;
  }

  export interface IBand {
    readonly joint: string;
    /** Distance below the layer origin in wearer metres. */
    readonly depth: number;
  }
}
