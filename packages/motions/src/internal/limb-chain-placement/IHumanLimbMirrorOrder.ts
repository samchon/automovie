import type { IAutoMoviePose } from "@automovie/interface";

/** A paired-arm problem's order against its mirror image, and that image. */
export interface IHumanLimbMirrorOrder {
  /**
   * 0 where the problem's key equals its image's, -1 where the problem's is
   * the lesser, 1 where it is the greater.
   */
  order: number;

  /** The pose's mirror image, built once at the first read. */
  image(): IAutoMoviePose;
}
