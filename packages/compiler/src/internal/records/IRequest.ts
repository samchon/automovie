import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
} from "@automovie/interface";

import type { IAutoMovieCompilerExecution } from "../../session";
import type { IFrame } from "./IFrame";
import type { IRecord } from "./IRecord";
import type { IRequestPlan } from "./IRequestPlan";
import type { IStore } from "./IStore";
import type { IForest } from "./inputs/IForest";
import type { ISelection } from "./inputs/ISelection";
import type { publicationCopies } from "./publicationCopies";

/** One outermost request with everything that runs inside it. */
export interface IRequest extends ISelection {
  readonly store: IStore;
  readonly number: number;
  readonly publication?: ReturnType<typeof publicationCopies>;

  /** The declarations it began with, and those of other entries that it asked. */
  readonly base: IForest;
  readonly bases: Set<IForest>;

  /** Frozen fields lent in this request and the snapshot index for its latest read. */
  projected?: {
    readonly fields: WeakSet<object>;
    current: ReadonlySet<object>;
    has(item: object): boolean;
  };

  /** Proofs for entry answers read under other declarations, valid until a record changes. */
  borrowed?: Map<IForest, Map<IRecord, boolean>>;

  /** The computations that run now, outermost first, with their names. */
  readonly running: Map<string, string>;

  /** An enclosing plain answer already stores all its child reads. */
  plainDepth?: number;

  /** Records without an address, with the address that another version of them holds in this request. */
  readonly aside: Map<string, { readonly unit: string; readonly record: IRecord }>;

  /** The addresses with further versions that were asked for. */
  readonly units: Set<string>;

  /** Records that ran in this request, and those that lost their last reader. */
  readonly admitted: Set<IRecord>;
  readonly loose: Set<IRecord>;

  /** Trustworthy planner-proven intermediate use counts for this outermost request, if any. */
  readonly plan?: IRequestPlan;

  /** Remaining planned consumer counts per record within this request. */
  planUses?: Map<IRecord, number>;

  /** Planned records whose remaining use count reached zero in this request. */
  exhausted?: Set<IRecord>;

  /** Eviction events deferred from mid-request planned releases until `trim` finishes. */
  evicted?: IAutoMovieCompilerExecution[];

  /** Where reads are written now, and the only context that is valid. */
  frame?: IFrame;
  context?: IAutoMovieCompilerQueryContext;

  /** The finding that was thrown to end the request. */
  refusal?: IAutoMovieCompilerFinding<"cycle">;
}
