/** Measurements over one uninterrupted interval. Samples do not bound the motion between them. */
export interface IAutoMovieStagingSample {
  /** Index into the report's requested parts, starting at zero. */
  readonly request: number;

  /** First and last seconds, read from inside the interval. */
  readonly start: number;
  readonly end: number;

  /** Why a requested quantity could not be measured. */
  readonly reason?: string;

  /** Deviation from the frame chord in the coordinate's own unit. */
  readonly drift?: {
    readonly maxDrift: number;
    readonly rmsDrift: number;
    readonly worstSecond: number;
    readonly evaluatedSubframes: number;
  };

  /** Jerk in coordinate units per second cubed, with and without difference correction. */
  readonly jerk?: {
    readonly correctedBandRms: number;
    readonly uncorrectedBandRms: number;
    readonly correctedPeakAmplitude: number;
    readonly uncorrectedPeakAmplitude: number;
    readonly peakHz: number;
    readonly totalRms: number;
    readonly binCount: number;
    readonly undecided: boolean;
  };

  /** Integrated slip in metres, peak relative speed in metres per second and its time. */
  readonly distance?: number;
  readonly peakSpeed?: number;
  readonly worstSecond?: number;
}
