import type { IAutoMovieSoftBodySurface } from "../soft/IAutoMovieSoftBodySurface";

/** An immutable accepted prefix on one production clock. */
export interface IAutoMovieGarmentHistory {
  /** Unique instance across subjects and layers. */
  readonly subject: string;
  readonly item: string;
  readonly cut: string;
  readonly material: string;
  readonly start: number;
  readonly end: number;
  /** Seconds on the displayed pose clock. Outside the accepted prefix returns null. */
  readonly sample: (t: number) => IAutoMovieGarmentHistory.IFrame | null;
}

export namespace IAutoMovieGarmentHistory {
  /** One derived draw mesh in world metres, with a separate UV chart per panel. */
  export interface IFrame {
    readonly support: string;
    readonly time: number;
    readonly surface: IAutoMovieSoftBodySurface;
  }
}
