import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";

/** A capture record that settles a check without the bytes of its stills. */
export interface ICaptureSettled {
  readonly type: "settled";
  readonly verdict: AutoMovieCompilerCheckJudging.IVerdict;
}
