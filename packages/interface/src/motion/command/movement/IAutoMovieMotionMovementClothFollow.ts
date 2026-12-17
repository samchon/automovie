import type { IAutoMovieIndexedSoftCloth } from "../../../soft/IAutoMovieIndexedSoftCloth";

/** Cloth that hangs from a moving body and swings with it. */
export interface IAutoMovieMotionMovementClothFollow {
  /** The followed body. */
  readonly type: "clothFollow";

  /**
   * The garment at rest with its mass, solver and colliders. Its anchors are
   * the attachments: the particles held at the wearer's bones.
   */
  readonly cloth: IAutoMovieIndexedSoftCloth;

  /** The subject whose displayed body the cloth follows and rests on. */
  readonly wearer: string;
}
