import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Explicit center-of-mass state for a contribution, body, assembly or link.
 *
 * Available when total mass is known and every positive-mass contribution
 * provides a center; `"none"` applies only to a weightless total or one without
 * any contribution.
 */
export type IAutoMovieMassCenter =
  | IAutoMovieMassCenter.IKnown
  | IAutoMovieMassCenter.IUnavailable
  | IAutoMovieMassCenter.INone;

export namespace IAutoMovieMassCenter {
  /** Center of mass in the owning frame, metres. */
  export interface IKnown {
    readonly type: "known";
    readonly value: IAutoMovieVector3;
  }

  /** Center unavailable because one or more contributions lack mass or center. */
  export interface IUnavailable {
    readonly type: "unavailable";

    /**
     * Public owner names of contributions missing mass or center.
     *
     * @minItems 1
     */
    readonly missing: readonly string[];
  }

  /** No center to state (weightless total or no contribution). */
  export interface INone {
    readonly type: "none";
  }
}
