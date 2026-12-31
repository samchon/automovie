import type { IAutoMovieColor } from "@automovie/interface";

/** The looks and the light of a road vehicle's lenses. Every colour is linear. */
export interface IVehicleLenses {
  /** A head lamp's lens unlit; lit, it has the colour of its beam. */
  head: IVehicleLenses.Rgb;

  /** The lens that a tail lamp and its brake lamp share. */
  tail: IVehicleLenses.ILens;

  /** An indicator's lens. */
  indicator: IVehicleLenses.ILens;

  /**
   * What share of the rear lens's full light the tail lamp gives, and what the brake
   * lamp adds to it.
   */
  share: { tail: number; brake: number };

  /** How rough each lens is, from 0 for a mirror to 1. */
  roughness: number;
}
export namespace IVehicleLenses {
  /** A linear colour. */
  export type Rgb = Readonly<Pick<IAutoMovieColor, "r" | "g" | "b">>;

  /** The colours of one lens: its look while it is dark, and the light that it gives. */
  export interface ILens {
    unlit: Rgb;
    lit: Rgb;
  }
}
