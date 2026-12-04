import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import * as implementation from "../internal/native-body/humanF1SourceScope";

/** Production cap/clock requests shared by construction and complete original-source readers. */
export namespace AutoMovieHumanF1SourceScope {
  /** Closed production roles; supplied clock values affect sampling, not scalar functions. */
  export type Scope =
    | IArmScope
    | IHandOrLegScope
    | ITrunkOrNoseScope
    | IBreastOrEarScope;

  export interface IArmScope {
    kind: "arm";
    until: number;
    turn?: number;
  }

  export type IHandOrLegScope = {
    kind: "hand" | "leg";
    turn?: number;
  };

  export type ITrunkOrNoseScope = {
    kind: "trunk" | "nose";
    phase: number;
  };

  export type IBreastOrEarScope = {
    kind: "breast" | "ear";
  };

  /** One actual family request, distinct from its cap-inclusive native source domain. */
  export interface IResult {
    /** Complete controls with the production cap and clock scope applied once. */
    family: IAutoMovieHumanConicLoft.IFamily;
    /** Requested wall sampling interval in physical mm; caps retain their own extra domain. */
    wallDomain: readonly [number, number];
  }

  /** Resolve the same cap/kept-wall request for the source producer and its independent reader. */
  export function resolve(family: IAutoMovieHumanConicLoft.IFamily, scope: Scope): IResult {
    return implementation.resolve(family, scope);
  }
}
