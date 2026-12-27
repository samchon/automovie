/**
 * Points of the midline and beside it, `[x, y]`, forward and up, calibration
 * millimetres.
 */
export interface IHumanHeadLandmarks {
  /** Glabella. */
  glabella: IHumanHeadLandmarks.P2;

  /** Frontotemporale, the deepest place of the temple over the ridge of the brow. */
  frontotemporale: IHumanHeadLandmarks.P2;

  /** Zygofrontale, the outer end of the brow on the upper edge of the orbit. */
  zygofrontale: IHumanHeadLandmarks.P2;

  /** Nasion, which the face height and the nose height measure. */
  nasion: IHumanHeadLandmarks.P2;

  /** Sellion, the deepest point of the root of the nose under the nasion. */
  sellion: IHumanHeadLandmarks.P2;

  /** Pronasale. */
  pronasale: IHumanHeadLandmarks.P2;

  /** Subnasale. */
  subnasale: IHumanHeadLandmarks.P2;

  /** Stomion. */
  stomion: IHumanHeadLandmarks.P2;

  /** Upper vermilion border, the upper vermilion height from stomion. */
  labraleSuperius: IHumanHeadLandmarks.P2;

  /** Lower vermilion border, the lower vermilion height from stomion. */
  labraleInferius: IHumanHeadLandmarks.P2;

  /** Pogonion, the chin's most prominent point. */
  pogonion: IHumanHeadLandmarks.P2;

  /** Menton. */
  menton: IHumanHeadLandmarks.P2;

  /** The middle of the two tragia. */
  tragion: IHumanHeadLandmarks.P2;

  /** Zygion. */
  zygion: IHumanHeadLandmarks.P2;

  /** Gonion. */
  gonion: IHumanHeadLandmarks.P2;
}

/** Named shapes of `IHumanHeadLandmarks`. */
export namespace IHumanHeadLandmarks {
  /** A landmark's forward place and height. */
  export type P2 = [number, number];
}
