/**
 * A scene's physical performance policy or an explicit body override.
 *
 * ResolvePhysicalPerformanceMode selects the body override when present,
 * otherwise the scene policy, and returns an owned copy. It rejects unknown
 * modes and exaggerated factors outside their ranges or a blank reason.
 * Kinematic mode uses authored motion and geometric receipts; simulated modes
 * use bounded tracking and solver contacts. Multipliers are dimensionless.
 */
export type IAutoMoviePerformanceMode =
  | IAutoMoviePerformanceMode.IKinematic
  | IAutoMoviePerformanceMode.ISimulated
  | IAutoMoviePerformanceMode.IExaggerated;

/** Named shapes of `IAutoMoviePerformanceMode`. */
export namespace IAutoMoviePerformanceMode {
  /** The `kind: "kinematic"` variant of `IAutoMoviePerformanceMode`. */
  export interface IKinematic {
    /** Authored motion and geometric receipts, with no solver. */ kind: "kinematic";
  }

  /** The `kind: "simulated"` variant of `IAutoMoviePerformanceMode`. */
  export interface ISimulated {
    /** Bounded tracking and solver contacts. */
    kind: "simulated";
  }

  /** The `kind: "exaggerated"` variant of `IAutoMoviePerformanceMode`. */
  export interface IExaggerated {
    /** Solver behavior with reviewed departures. */ kind: "exaggerated";
    /** Positive multiplier on incoming impulses. */ impulse: number;
    /** Nonnegative multiplier on gravity. */ gravity: number;
    /** Positive multiplier on contact compliance. */ compliance: number;
    /** Screenplay/settings reason for the departure. */ reason: string;
  }
}
