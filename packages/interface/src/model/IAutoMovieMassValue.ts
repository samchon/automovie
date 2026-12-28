/**
 * Explicit aggregate mass state for a body, assembly or kinematic link.
 *
 * Separates a strictly positive total (`"known"`), a known zero total from at
 * least one weightless contribution (`"weightless"`), a total blocked by one or
 * more unknown contributions (`"unavailable"`), and the complete absence of
 * mass contributions (`"none"`, without a number or finding).
 */
export type IAutoMovieMassValue =
  | IAutoMovieMassValue.IKnown
  | IAutoMovieMassValue.IWeightless
  | IAutoMovieMassValue.IUnavailable
  | IAutoMovieMassValue.INone;

export namespace IAutoMovieMassValue {
  /** Strictly positive mass sum in kilograms. */
  export interface IKnown {
    readonly type: "known";

    /**
     * Total mass in kilograms.
     *
     * @exclusiveMinimum 0
     */
    readonly kg: number;
  }

  /** Known zero mass from at least one weightless contribution and no positive or unknown contribution. */
  export interface IWeightless {
    readonly type: "weightless";
    readonly kg: 0;
  }

  /** Total mass unavailable because at least one contribution has unknown mass. */
  export interface IUnavailable {
    readonly type: "unavailable";

    /**
     * Public owner names of every contribution whose mass is unknown.
     *
     * @minItems 1
     */
    readonly missing: readonly string[];
  }

  /** No mass contribution exists (decoration-only or empty carrier); carries no number and no finding. */
  export interface INone {
    readonly type: "none";
  }
}
