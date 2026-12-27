import type { AutoMovieCompilerCheckJudging } from "../../services/AutoMovieCompilerCheckJudging";

/** A control record and the movie that it has to belong to. */
export interface IControlsProps {
  readonly subject: string;

  /** Lowercase SHA-256 of the movie. */
  readonly sha256: string;
  readonly expected: AutoMovieCompilerCheckJudging.IDeliveryAudit["expected"];

  /** Every frame of the movie in order. */
  readonly frames: readonly AutoMovieCompilerCheckJudging.IDeliveredFrame[];
  readonly controls: AutoMovieCompilerCheckJudging.IDeliveredControls;

  /** The required passes, each once. */
  readonly passes: readonly string[];
}
