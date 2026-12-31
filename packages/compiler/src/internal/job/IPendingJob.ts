import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerJobRequest } from "../../session";
import type { IJobOffer } from "./IJobOffer";

/** Work that is running or waits for its turn, and which requests may join it. */
export interface IPendingJob {
  readonly work: ReturnType<AutoMovieCompiler["runJob"]>;
  /** A bounded caller can stop only work under the same allowance. */
  readonly checkpoint?: IAutoMovieCompilerJobRequest.ITrial["checkpoint"];
  readonly limit: number;
  readonly replace: boolean;
  readonly verify: IAutoMovieCompilerJobRequest["verify"];
  /** Shared abort controller and verifier deduplication across joined peers of this cohort. */
  readonly cohort: {
    readonly controller: AbortController;
    /** Number of live subscribers in each entry sharing this address. */
    readonly entries: Map<string, number>;
    readonly verdicts: Map<
      IAutoMovieCompilerJobRequest["verify"],
      {
        readonly work: ReturnType<AutoMovieCompiler["runJob"]>;
        readonly demand: IPendingJob.IDemand;
      }
    >;
    detachSessionAbort?: () => void;
    activeCallers: number;
    inFlightMembers: number;
    gateAcquired: boolean;
    releaseAdmission?: () => void;
    /** A handout may still need the candidate after the gate has reopened. */
    releaseCandidates?: Set<() => void>;
    readonly reserveBytes: number;
  };
  /** The next verifier may accept bytes the last one refused. */
  readonly offered: IJobOffer | undefined;
}

export declare namespace IPendingJob {
  /** Only callers sharing this verifier need its answer. */
  export interface IDemand {
    callers: number;
    disconnect?: () => void;
  }
}
