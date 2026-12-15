import type { IAutoMovieHumanF1NativeLaw } from "../construction/IAutoMovieHumanF1NativeLaw";

/** Fields exchanged by the F1 engineering control and capture paths. */
export namespace IAutoMovieHumanF1Engineering {
  /**
   * Five qualified source-tape driver ratios, in declared order rather than a
   * joint population percentile.
   */
  export type IRatios = Record<
    "hip" | "omphalion" | "underbust" | "bust" | "neck",
    number
  >;

  /**
   * Original bare-source tape readings, physical mm; skin features and final
   * bands are separate checks.
   */
  export interface IReading {
    /**
     * Material-plane source tapes except bust's current anterior-apex
     * horizontal plane.
     */
    girths: IRatios;
    /**
     * Bare trunk tape at that same current bust plane, excluding both breast
     * caps.
     */
    bareBust: number;
  }

  /**
   * A resolved field handoff; capture consumes fields without solving or
   * applying ratios again. A resolved status concerns input/constraint
   * resolution, not geometric acceptance.
   */
  export interface IResolvedCase {
    /** Stable engineering identifier. */
    id: string;
    /** Complete same-invocation full fields for assembleNative. */
    fields: IAutoMovieHumanF1NativeLaw.IFields;
    /** Original hypothesis inputs, with explicit support breadth in mm. */
    rawDrivers: IResolvedCaseRawDrivers;
    /**
     * Numerical resolution; null means the quantity was not
     * requested/available.
     */
    resolution: IResolvedCaseResolution;
    /**
     * Actual signed residual of every requested tape, mm; null for direct full
     * fields.
     */
    girthResiduals: IRatios | null;
    /** Protocol/response/scope limits that stay with every artifact and capture. */
    qualification: string[];
  }

  /** How a case's bust girth target was resolved. */
  export interface IResolvedCaseResolution {
    /**
     * `resolved` for a case given directly as fields, `infeasible` when the
     * measured bust misses its target, `unavailable` when no target or
     * measurement exists.
     */
    status: "resolved" | "infeasible" | "unavailable";

    /** Bust girth the ratios ask for, mm; null without an F1 baseline tape. */
    target: number | null;

    /** Measured bust girth of the case's fields, mm; null when not measured. */
    actual: number | null;

    /** `actual` minus `target`, mm; null when either is null. */
    residual: number | null;

    /** Why the case is not resolved; null when resolved. */
    reason: string | null;
  }

  /** The hypothesis a case was derived from. */
  export interface IResolvedCaseRawDrivers {
    /**
     * `f1` for the reference figure, `bust-only` or `all-site` for scaled
     * tapes, `support` or `full-field` for directly given fields.
     */
    mode: "f1" | "bust-only" | "all-site" | "support" | "full-field";

    /** Tape ratios against F1; all 1 for a directly given case. */
    ratios: IRatios;

    /** Distance between the two hip joint centres, mm. */
    hipJointCentreBreadth: number;
  }
}
