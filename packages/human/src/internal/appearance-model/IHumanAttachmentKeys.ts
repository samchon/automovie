import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstancePatch,
} from "@automovie/interface";

/** Poses at which some driven body shapes reach their full weight. */
export interface IHumanAttachmentKeys {
  /** Skin the body belongs to. */
  readonly skin: IAutoMovieHumanPreparedSkin;

  /**
   * Key poses as changes from rest. At each one the last driven body shape with
   * any weight has its full weight.
   */
  readonly poses: readonly IAutoMovieHumanSkinInstancePatch[];
}
