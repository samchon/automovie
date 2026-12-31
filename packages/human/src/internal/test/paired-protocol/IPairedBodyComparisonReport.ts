import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IPairedBodyRejection } from "./IPairedBodyRejection";

/** Complete paired validation report comparing a reference record against Human resolution and surfaces. */
export interface IPairedBodyComparisonReport {
  /** True only when an authorized licensed reference and achieved contours pass every gate. */
  readonly verified: boolean;
  /** True when the protocol checks passed on a synthetic control (distinct from external verification). */
  readonly syntheticControlPassed: boolean;
  readonly comparisonKind: "targetDriven" | "achievedDriven" | "presetRemeasured";
  readonly rejections: readonly IPairedBodyRejection[];
  readonly measurementBuckets: {
    readonly observed: Readonly<Record<string, number>>;
    readonly inferred: Readonly<Record<string, number>>;
    readonly defaulted: Readonly<Record<string, number>>;
    readonly missing: readonly string[];
    readonly corrected: Readonly<Record<string, number>>;
  };
  readonly targetDrivenHumanMeasures: Readonly<Record<string, number>>;
  readonly achievedDrivenHumanMeasures: Readonly<Record<string, number>>;
  readonly rigidAlignment: {
    readonly rmsErrorMm: number;
    readonly rotationDeterminant: number;
    readonly scaleFactor: 1;
    readonly translationMm: AutoMovieVector3Tuple;
  } | null;
  readonly contourDistancesMm: readonly {
    readonly feature: string;
    readonly side: "left" | "right" | "midline";
    /** Signed Human displacement along the reference normal. Positive is outside. */
    readonly signedProfileMm: readonly number[] | null;
    /** Worst normalized dot product of paired outward normals. */
    readonly minimumNormalDot: number | null;
    readonly refToHumanMax: number;
    readonly humanToRefMax: number;
    readonly symmetricMean: number;
  }[];
  /** Maxima over all sites and the equally weighted mean of their symmetric means. */
  readonly bidirectionalDistanceMm: {
    readonly refToHumanMax: number;
    readonly humanToRefMax: number;
    readonly symmetricMean: number;
  } | null;
  readonly tapeResidualsMm: Readonly<
    Record<
      string,
      {
        readonly targetMm: number;
        readonly achievedMm: number;
        readonly humanFromTargetsMm: number;
        readonly humanFromAchievedMm: number;
      }
    >
  >;
  readonly unmatchedSemantics: readonly string[];
}
