import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";

/**
 * Explicit inertia-tensor state about the center of mass for a contribution,
 * body, assembly or link.
 *
 * Available when the center is available and every positive-mass contribution
 * provides its inertia tensor; `"none"` applies only to a weightless total or
 * one without any contribution.
 */
export type IAutoMovieMassMoments =
  | IAutoMovieMassMoments.IKnown
  | IAutoMovieMassMoments.IUnavailable
  | IAutoMovieMassMoments.INone;

export namespace IAutoMovieMassMoments {
  /** Symmetric inertia tensor about the center of mass along the owning frame's axes, kg m². */
  export interface IKnown {
    readonly type: "known";
    readonly value: IAutoMovieCompiledModel.IInertia;
  }

  /** Moments unavailable because one or more contributions lack mass, center or inertia. */
  export interface IUnavailable {
    readonly type: "unavailable";

    /**
     * Public owner names of contributions missing mass, center or inertia.
     *
     * @minItems 1
     */
    readonly missing: readonly string[];
  }

  /** No moments to state (weightless total or no contribution). */
  export interface INone {
    readonly type: "none";
  }
}
