import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieErrorAlternatives } from "./IAutoMovieErrorAlternatives";
import type { IAutoMovieErrorRange } from "./IAutoMovieErrorRange";

/** A located SDK finding with the observed value and an actionable repair. */
export interface IAutoMovieError<
  Domain extends string = string,
  Kind extends string = string,
> {
  /** Domain whose public operation produced this finding. */
  readonly domain: Domain;

  /** Category of finding within that domain. */
  readonly kind: Kind;

  /** Whether realization failed or completed with a plausibility concern. */
  readonly severity: "error" | "warning";

  /** Input path or named axis the author can change. */
  readonly path: string;

  /** The authored input or measurement that produced the finding. */
  readonly value: unknown;

  /** The condition the operation requires. */
  readonly expected: string;

  /** Why the supplied value or composition missed that condition. */
  readonly reason: string;

  /** An actionable correction for the author. */
  readonly fix: string;

  /** Film address when the producer can identify where to inspect the finding. */
  readonly location?: IAutoMovieError.ILocation;
}

/** Feasible inputs and the in-film address of a finding. */
export namespace IAutoMovieError {
  /** Bounded numbers or a list of authored choices. */
  export type IFeasible = IAutoMovieErrorRange | IAutoMovieErrorAlternatives;

  /** Address available to a time-based inspection or overlay. */
  export interface ILocation {
    /** Name of the affected subject. */
    readonly subject?: string;

    /** Name of the affected action. */
    readonly act?: string;

    /** One-based occurrence of the action. */
    readonly instance?: number;

    /** Second on the film clock. */
    readonly filmTime?: number;

    /** Witness position in metres in the scene's world frame. */
    readonly point?: IAutoMovieVector3;
  }
}
