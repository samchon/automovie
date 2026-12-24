/** Where a swing of a ball lies on its way to the border. */
export interface ISwingShare {
  /** Share of the way to the border: 0 in the middle, 1 at the border and more beyond it. */
  readonly share: number;

  /** Angle from the pole of the border, degrees. The pole of an ellipse is the swing 0. */
  readonly angle: number;

  /** Azimuth around the pole, degrees, from 0 to 360. Around the swing 0 it is 0 toward `x` and 90 toward `y`. */
  readonly azimuth: number;

  /**
   * Change of `share` for one degree of each value of the swing. There is none at the pole and
   * opposite to it, two where the azimuth is that of a row, and one elsewhere. Of two the first
   * belongs to the lower azimuths.
   */
  readonly slopes: readonly ISwingShare.ISlope[];

  /**
   * Whether both slopes meet at a dent, so that the border allows what one of both sides allows.
   * Without a dent it allows only what both sides do.
   */
  readonly dent: boolean;

  /**
   * Azimuths between which the slope has no jump, degrees, around the present one. The first may
   * be below 0 and the second above 360, or `null` when there is no jump at any azimuth.
   */
  readonly between: readonly [from: number, to: number] | null;
}
export namespace ISwingShare {
  /** Change for one degree of each value of the swing. */
  export interface ISlope {
    readonly x: number;
    readonly y: number;
  }
}
