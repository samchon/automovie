import type { IAutoMovieCompilerDependency, IAutoMovieCompilerQueryContext } from "@automovie/interface";

import type { IAutoMovieCompilerExecution, IAutoMovieCompilerJobRequest } from "../../session";
import type { IArchive } from "./IArchive";
import type { ICharge } from "./ICharge";
import type { IIndexedPart } from "./IIndexedPart";
import type { IKept } from "./IKept";
import type { IOwnerIndex } from "./IOwnerIndex";
import type { IQuery } from "./IQuery";
import type { IRecord } from "./IRecord";
import type { ISharedStore } from "./ISharedStore";
import type { ITrace } from "./ITrace";
import type { IBrands } from "./inputs/IBrands";

/** Everything that a session keeps between its requests. */
export interface IStore {
  /** Bytes beyond which only the answers of the last request stay. Infinity: each stays as long as its owner. */
  readonly capacity: number;
  /** Session byte limit for keeping optional history, even in an unlimited store. */
  readonly historyCapacity: number;
  readonly observe?: IAutoMovieCompilerExecution.Observe;
  /** The host's kept stage results, offered only to a session without providers of its own. */
  readonly keep?: IAutoMovieCompilerQueryContext["keep"];
  readonly trial?: () => IAutoMovieCompilerJobRequest.ITrial | undefined;

  /** Captured once, until the outer request has finished retiring answers. */
  activeTrial?: IAutoMovieCompilerJobRequest.ITrial | undefined;
  /** Set only during the synchronous kept request, even on storage failure. Null selects no trial. */
  keptTrial?: IAutoMovieCompilerJobRequest.ITrial | null | undefined;
  /** Identify a session to a meter without handing out its private records. */
  trialOwner?: object;
  /** Declarations and pins are fixed during a synchronous read. */
  trialRoots?: number;
  /** Lazy allocations private to opaque readers, outside the record capacity estimate. */
  trialWorkspace?: number;
  /** Session bytes already owned by the current generation of the shared store. */
  trialShared?: { entries: number; bytes: number };
  /** Detached copies awaiting adoption by a record or release at request end. */
  trialCopies?: {
    readonly buffers: WeakMap<object, () => void>;
    readonly pending: Set<() => void>;
  };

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
  /** Objects proven to have no collection or buffer slots on this request. Never a proof about their contents. */
  ordinarySlots?: WeakSet<object>;

  /** Request-scoped digests or encoded slices of immutable/projected subtrees already encoded during this request. */
  activeEncodedParts?: Map<object, { readonly digest: string | null; readonly bytes?: Uint8Array }>;

  /** Session-local Merkle 128-bit hashes cached for deeply immutable or projected plain subtrees. */
  localHashes?: WeakMap<object, readonly [number, number, number, number]>;

  /** Request-scoped root structural hashes carried over into `IKept.localHash` if the root is later kept. */
  activeLocalHashes?: Map<object, string>;

  /** Once an archive runs on this session, stay in canonical version mode so warm archive hits match. */
  usedArchive?: true;

  /**
   * Compiler-internal engine subtrees (e.g. Kinematics playback plans) composed solely of
   * standard plain objects, arrays, Maps, Sets, and typed arrays with no accessors, symbols,
   * or masked prototypes. Still checked for escaped handles and honest byte accounting.
   */
  trustedPlain?: WeakSet<object>;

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

  /** Nonextensible views constructed from owned bytes, with no extra fields. */
  ownedViews?: WeakSet<ArrayBufferView>;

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

  /**
   * Plain objects and arrays frozen by `measureValue` whose entire subtree contains zero Maps,
   * accessors, symbols, non-enumerable properties, or handles (only plain data and binary storage).
   */
  frozenVerified?: WeakSet<object>;

  /** Weak object identities for roots and collections tracked in `IRecord.scope`. */
  identities: WeakMap<object, number>;
  nextIdentity: number;

  /** The records by their address. */
  readonly records: Map<string, IRecord>;

  /** Proven owners and the records that still need the next retirement pass. */
  ownerIndex?: IOwnerIndex;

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
