import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/** Measurements at requested seconds of the finished motion, without changing its playback. */
export namespace IAutoMovieStagingSampling {
  /** Sample one coordinate between frames or measure its jerk in a frequency band. */
  export interface ICoordinate {
    readonly type: "coordinate-sampling";
    readonly coordinate: IAutoMovieCoordinateReference;

    /** Increasing frame times in seconds. Frequency measurements require uniform spacing. */
    readonly seconds: readonly number[];

    /** Frames per second. */
    readonly sampleRate: number;

    /** Number of equally spaced interior points to compare with each frame chord. */
    readonly drift?: { readonly substeps: number };

    /** Frequencies below half the frame rate, on each continuous stretch separately. */
    readonly jerk?: {
      readonly minHz: number;
      readonly maxHz: number;
      readonly window: "hann" | "rectangular";
      readonly maxWindowSeconds: number;
    };
  }

  /** Sample relative material slip while a contact is in effect. */
  export interface IContact {
    readonly type: "contact-sampling";

    /** Zero-based occurrence in the report's statement list. */
    readonly statement: number;

    /** Increasing sample times in seconds. */
    readonly seconds: readonly number[];

    /** Warn above this integrated distance in metres per uninterrupted stretch. */
    readonly maxDistance: number;
  }
}
