/**
 * Points of the midline and beside it, `[x, y]`, forward and up, calibration
 * millimetres.
 */
export interface IAutoMovieHumanHeadLandmarks {
  /** Glabella. */
  glabella: IAutoMovieHumanHeadLandmarks.P2;

  /** Nasion. */
  nasion: IAutoMovieHumanHeadLandmarks.P2;

  /** Pronasale. */
  pronasale: IAutoMovieHumanHeadLandmarks.P2;

  /** Subnasale. */
  subnasale: IAutoMovieHumanHeadLandmarks.P2;

  /** Stomion. */
  stomion: IAutoMovieHumanHeadLandmarks.P2;

  /** Upper vermilion border, the upper vermilion height from stomion. */
  labraleSuperius: IAutoMovieHumanHeadLandmarks.P2;

  /** Lower vermilion border, the lower vermilion height from stomion. */
  labraleInferius: IAutoMovieHumanHeadLandmarks.P2;

  /** Pogonion, the chin's most prominent point. */
  pogonion: IAutoMovieHumanHeadLandmarks.P2;

  /** Menton. */
  menton: IAutoMovieHumanHeadLandmarks.P2;

  /** Gnathion, where the chin's turn faces forward and down. */
  gnathion: IAutoMovieHumanHeadLandmarks.P2;

  /** The middle of the two tragia. */
  tragion: IAutoMovieHumanHeadLandmarks.P2;

  /** Zygion. */
  zygion: IAutoMovieHumanHeadLandmarks.P2;

  /** Frontotemporale. */
  frontal: IAutoMovieHumanHeadLandmarks.P2;

  /** Gonion. */
  gonion: IAutoMovieHumanHeadLandmarks.P2;
}

/** Named shapes of `IAutoMovieHumanHeadLandmarks`. */
export namespace IAutoMovieHumanHeadLandmarks {
  /** A landmark's forward place and height. */
  export type P2 = [number, number];
}
