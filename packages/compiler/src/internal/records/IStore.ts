import type { IAutoMovieCompilerDependency } from "@automovie/interface";

import type { IAutoMovieCompilerExecution } from "../../session";
import type { IArchive } from "./IArchive";
import type { ICharge } from "./ICharge";
import type { IIndexedPart } from "./IIndexedPart";
import type { IKept } from "./IKept";
import type { IQuery } from "./IQuery";
import type { IRecord } from "./IRecord";
import type { ISharedStore } from "./ISharedStore";
import type { ITrace } from "./ITrace";
import type { IBrands } from "./inputs/IBrands";

/** Everything that a session keeps between its requests. */
export interface IStore {
  /** Bytes beyond which only the answers of the last request stay. Infinity: each stays as long as its owner. */
  readonly capacity: number;
  readonly observe?: IAutoMovieCompilerExecution.Observe;

  /** Optional caller-owned bounded store for pure invariant queries (`edges.length === 0`). */
  readonly shared?: ISharedStore;

  /** Optional compiler digest lookup for partitioning shared-store entries across bundle versions. */
  readonly codeVersion?: (entry: string) => string;

  /** The program that admitted this session's queries, fixed at first use. */
  bundle?: string;
  /** A generation mismatch remains stale even if the host switches back. */
  changedBundle?: true;

  /** Optional host-injected brand tests for non-throwing plain-shape checks. */
  readonly brands?: IBrands;

  /** Session-scoped provider and generator installation token for shared-store partitioning. */
  readonly installation: string;

  /** Deterministic cross-process provider identity (`complete: false` if any unversioned custom provider exists). */
  readonly providerIdentity: IAutoMovieCompilerDependency;

  /** Synchronous stack of active `request.trace` collectors (empty when not tracing). */
  readonly traces: ITrace[];

  /** Current nesting depth inside `runRecord` query executions. */
  recordDepth: number;

  /** Changes when a published dependency graph is replaced in place. */
  graphVersion: number;

  readonly queries: Map<string, IQuery>;

  /** Objects that belong to a running request and may stand in no answer. */
  handles: WeakSet<object>;

  /**
   * Lists, records and maps that hold own enumerable data alone all the way down, because the
   * store made the copy or described every slot of it once. A later snapshot keeps their identity
   * and describes nothing. A small part is left out, as in `SMALL_PART`.
   *
   * The number is the bytes of a part all of whose own parts are small, which no later snapshot
   * walks again. Nobody writes into such a part any more. Any other part has 0 and is measured again.
   */
  verifiedPlain: WeakMap<object, number>;

  /**
   * Kept values and long lists that are frozen all the way down and hold no buffer and no map. An
   * answer that takes one over neither freezes it again nor looks for what could change in it.
   */
  immutable: WeakSet<object>;

  /** Weak object identities for roots and collections tracked in `IRecord.scope`. */
  identities: WeakMap<object, number>;
  nextIdentity: number;

  /** The records by their address. */
  readonly records: Map<string, IRecord>;

  /** The further versions of an address that the last two requests for it used. */
  readonly beside: Map<string, Set<IRecord>>;

  /** Plain answers indexed until their last charged owner is released. */
  readonly kept: Map<object, IKept>;

  /** Settled opaque values and their settled answer wrappers, until their last owner releases them. */
  readonly opaqueKept: Map<object, ReadonlyMap<object, number>>;

  /** Named parts of the kept answers that were used in another value, until the last of these is released. */
  readonly partDigests: Map<object, IIndexedPart>;

  /** Monotonic id generator for kept answers owned by this store. */
  keptIds: number;

  /** What is held in memory, each object once. */
  readonly charges: Map<object, ICharge>;
  bytes: number;
  peak: number;

  /** Set while `keepResult` runs a request. */
  archive?: IArchive;

  /** The last stamp of a forest and the last number of a request. */
  stamps: number;
  requests: number;

  /** The number of the last request before the present edition of the declarations, and before the one before it. */
  editions: { readonly before: number; readonly present: number };

  /**
   * No kept answer was last asked for in an earlier request than this one. An answer that is asked for again only
   * moves up, so what `keepReached` last found stays a lower bound until it runs again.
   */
  oldest: number;

  /** Whether declarations have gone since the last request, so that their answers go behind the next one. */
  isEdited: boolean;
}
