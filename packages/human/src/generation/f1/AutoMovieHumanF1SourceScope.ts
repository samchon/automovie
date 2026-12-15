import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanF1SourceScopeResolve } from "../../internal/native-body/f1-source-scope/humanF1SourceScopeResolve";

/** Production cap/clock requests shared by construction and complete original-source readers. */
export namespace AutoMovieHumanF1SourceScope {
  /** Closed production roles; supplied clock values affect sampling, not scalar functions. */
  export type Scope =
    | IArmScope
    | IHandOrLegScope
    | ITrunkOrNoseScope
    | IBreastOrEarScope;

  /** End the arm wall no later than `until` millimetres. */
  export interface IArmScope {
    /** Discriminates the arm. */
    kind: "arm";

    /** The station the wall ends at or before, mm. */
    until: number;

    /** The family's turn, replacing its own when supplied. */
    turn?: number;
  }

  /** End the wall at the final tip's start when present. */
  export type IHandOrLegScope = {
    /** Discriminates the hand or the leg. */
    kind: "hand" | "leg";

    /** The family's turn, replacing its own when supplied. */
    turn?: number;
  };

  /** Set the maximum angular sampling step in radians. */
  export type ITrunkOrNoseScope = {
    /** Discriminates the trunk or the nose. */
    kind: "trunk" | "nose";

    /** The maximum angular sampling step, radians. */
    phase: number;
  };

  /** Keep the source family and its full wall interval. */
  export type IBreastOrEarScope = {
    /** Discriminates the breast or the ear. */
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
    return humanF1SourceScopeResolve(family, scope);
  }
}
