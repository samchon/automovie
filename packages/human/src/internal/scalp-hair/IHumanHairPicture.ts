/** Picture of hairs that a card shows. */
export interface IHumanHairPicture {
  /** Texels across. */
  readonly width: number;

  /** Texels down. */
  readonly height: number;

  /** Shade in sRGB and coverage, four bytes a texel. */
  readonly shade: Uint8Array;
}
