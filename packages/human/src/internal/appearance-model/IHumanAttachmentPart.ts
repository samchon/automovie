import type { IAutoMovieMesh } from "@automovie/interface";

/** One side's brow or lashes as a skinned mesh. */
export interface IHumanAttachmentPart {
  /** Hair on the body's palette, with one shape per body shape that moves it. */
  readonly mesh: IAutoMovieMesh;

  /**
   * Largest share of a root's joint weight beyond the body's influences per
   * vertex. It is redistributed over the joints that remain.
   *
   * @minimum 0
   */
  readonly dropped: number;

  /**
   * Key poses of the skin that the hair does not meet, because they were refused
   * or flatten the skin under it. It rides the skin's other shapes there.
   */
  readonly lost: readonly string[];
}
