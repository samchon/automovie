import type { IHumanHairTile } from "./IHumanHairTile";

/** Pictures of the hairs on every strip of a cut. */
export interface IHumanHairAtlas {
  /** Edge of both images, texels. */
  readonly size: number;

  /** Place of each strip's picture, its first row at the roots. */
  readonly tiles: readonly IHumanHairTile[];

  /** Shade in sRGB and coverage, four bytes a texel. */
  readonly shade: Uint8Array;

  /**
   * Direction across the hairs in the strip's plane, from minus one to one in
   * the first two bytes, how far they agree in the third, and the share of the
   * light that other hair leaves them in the fourth.
   */
  readonly flow: Uint8Array;

  /** Coverage at which a cut shows as much hair as there is, from zero to one. */
  readonly cutoff: number;
}
