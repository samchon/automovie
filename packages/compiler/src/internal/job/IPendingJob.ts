import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerJobRequest } from "../../session";

/** Work that is running or waits for its turn, and which requests may join it. */
export interface IPendingJob {
  readonly work: ReturnType<AutoMovieCompiler["runJob"]>;
  readonly limit: number;
  readonly replace: boolean;
  readonly verify: IAutoMovieCompilerJobRequest["verify"];
  /** Generation of a storage hit, or null for fresh work. */
  readonly generation: string | null;
  /** The producer's answer remains available to peers with another verifier. */
  readonly offered: IAutoMovieCompilerJobRequest.IResult | undefined;
}
