import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IPairedBodyConstraint } from "./IPairedBodyConstraint";

/**
 * Independent adult reference record for paired body-control validation (#9086).
 *
 * Records provenance, coordinate frame, unit scale, constraint activation and
 * physical contours without conforming to or copying Human geometry.
 */
export interface IPairedBodyReferenceRecord {
  readonly provenance: {
    readonly engine: string;
    readonly engineVersion: string;
    readonly rigVersion: string;
    readonly identityVersion: string;
    readonly detailLevel: string;
    /** Native solver inputs required for an independent target-driven solve. */
    readonly pluginVersion?: string;
    readonly heightScaling?: boolean;
    readonly conformedToTargetMesh?: boolean;
    readonly authorized: boolean;
    readonly licensedReferencePresent: boolean;
    readonly achievedContoursPresent: boolean;
    readonly comparisonKind: "targetDriven" | "achievedDriven" | "presetRemeasured";
    /** True when this record is an offline synthetic protocol control rather than a licensed external asset. */
    readonly syntheticControl?: boolean;
  };
  readonly frame: {
    readonly posture: "A" | "T" | "bind";
    readonly unit: "cm" | "mm";
    /** Independent conversion factor asserted by the record (`10` for `cm -> mm`, `1` for `mm -> mm`). */
    readonly unitToMmScale: number;
    readonly handedness: "rightHanded" | "leftHanded";
    readonly upAxis: "Y" | "Z";
    readonly forwardAxis: "X" | "Y" | "Z";
    /** 4x4 column-major root transform of the reference neutral body. */
    readonly rootTransform: readonly number[];
  };
  readonly sex: "female" | "male";
  readonly statureMm: number;
  readonly massKg: number;
  readonly ageYears: number;
  readonly constraints: readonly IPairedBodyConstraint[];
  /** Physical landmarks in reference `frame.unit`. */
  readonly landmarks: Readonly<Record<string, AutoMovieVector3Tuple>>;
  /** Independently measured lengths for checking the export scale before registration. */
  readonly scaleChecks: readonly {
    readonly between: readonly [string, string];
    readonly lengthMm: number;
    readonly toleranceMm: number;
  }[];
  /** Physical cross-section contours in reference `frame.unit`. */
  readonly contours: readonly {
    readonly feature: string;
    readonly side: "left" | "right" | "midline";
    readonly points: readonly AutoMovieVector3Tuple[];
    /** Outward unit normals in the same frame, one per measured point. */
    readonly normals?: readonly AutoMovieVector3Tuple[];
  }[];
  /** Semantics known to remain unmatched between the reference and Human. */
  readonly unmatchedSemantics: readonly ("head" | "joints" | "weights" | "expressions")[];
}
