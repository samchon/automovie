import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerJobRequest } from "../../session";
import type { IJobOffer } from "./IJobOffer";

/** Work that is running or waits for its turn, and which requests may join it. */
export interface IPendingJob {
  readonly work: ReturnType<AutoMovieCompiler["runJob"]>;
  readonly limit: number;
  readonly replace: boolean;
  readonly verify: IAutoMovieCompilerJobRequest["verify"];
  /** The next verifier may accept bytes the last one refused. */
  readonly offered: IJobOffer | undefined;
}
