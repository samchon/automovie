import type { IAutoMovieCompilerJobRequest } from "../../session";
import type { ISourcePin } from "./ISourcePin";

/** Active synchronous dependency-trace collector pushed by `request.trace`. */
export interface ITrace {
  /** Keep one allowance through nested reads and final dependency encoding. */
  readonly trial?: IAutoMovieCompilerJobRequest.ITrial | undefined;
  /** `IStore.recordDepth` at the point where this trace scope began. */
  readonly depth: number;
  /** Canonical deduplicated direct input read tokens observed at `depth`. */
  readonly inputs: Set<string>;
  /** Dependencies as observed at `depth`, independent of the records' later lifetimes. */
  readonly recordDigests: Set<string>;
  /** Generation of each observed source, without retaining its declaration tree. */
  readonly sources: Map<string | ISourcePin, number | object>;
  /** Last local edition read at each address. Historical tokens stay in the digest. */
  readonly editions: Map<string, Map<string, number>>;
  /** False once any unversioned provider, stale view, or admission failure is observed. */
  complete: boolean;
}
