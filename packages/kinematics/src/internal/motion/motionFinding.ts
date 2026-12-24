import type {
  AutoMovieSolverTermination,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerVerdict,
  IAutoMovieSolverWitness,
} from "@automovie/interface";

/** Findings remain relative until the enclosing request supplies its source chain. */
export function motionFinding(
  producer: string,
  kind: string,
  segments: readonly (string | number)[],
  value: IAutoMovieCompilerRegistry.IRelative<string>["value"],
  expected: string,
  reason: string,
  fix: string,
  detail?: motionFinding.IDetail,
): IAutoMovieCompilerRegistry.IRelative<string> {
  return {
    domain: "compiler",
    severity: "error",
    producer,
    kind,
    path: "",
    segments,
    value,
    expected,
    reason,
    fix,
    sources: [],
    iterations: [],
    ...(detail?.termination !== undefined ? { termination: detail.termination } : {}),
    ...(detail?.witness !== undefined ? { witness: detail.witness } : {}),
    ...(detail?.verdict !== undefined ? { verdict: detail.verdict } : {}),
  };
}

export namespace motionFinding {
  export interface IDetail {
    readonly termination?: AutoMovieSolverTermination;
    readonly witness?: IAutoMovieSolverWitness;
    readonly verdict?: IAutoMovieCompilerVerdict;
  }
}
