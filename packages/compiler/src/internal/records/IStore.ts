import type { IAutoMovieCompilerExecution } from "../../session";
import type { IArchive } from "./IArchive";
import type { IKept } from "./IKept";
import type { IQuery } from "./IQuery";
import type { IRecord } from "./IRecord";
import type { ISharedStore } from "./ISharedStore";

/** Everything that a session keeps between its requests. */
export interface IStore {
  /** Bytes beyond which only the answers of the last request stay. Infinity: each stays as long as its owner. */
  readonly capacity: number;
  readonly observe?: IAutoMovieCompilerExecution.Observe;

  /** Optional caller-owned bounded store for pure invariant queries (`edges.length === 0`). */
  readonly shared?: ISharedStore;

  /** Optional compiler digest lookup for partitioning shared-store entries across bundle versions. */
  readonly codeVersion?: (entry: string) => string;

  readonly queries: Map<string, IQuery>;

  /** Objects that belong to a running request and may stand in no answer. */
  readonly handles: WeakSet<object>;

  /**
   * Lists, records and maps that hold own enumerable data alone all the way down, because the
   * store made the copy or described every slot of it once. A later snapshot measures them again
   * but keeps their identity and describes nothing. A small part is left out, as in `SMALL_PART`.
   */
  readonly verifiedPlain: WeakSet<object>;

  /** The records by their address. */
  readonly records: Map<string, IRecord>;

  /** The further versions of an address that the last two requests for it used. */
  readonly beside: Map<string, Set<IRecord>>;

  /** Plain answers indexed until their last charged owner is released. */
  readonly kept: Map<object, IKept>;

  /** Cached maximal sub-object part digests for live retained `kept` answers, ref-counted by owner lifetime. */
  readonly partDigests: Map<object, { readonly digest: string | null; references: number }>;

  /** Monotonic id generator for kept answers owned by this store. */
  keptIds: number;

  /** What is held in memory, each object once. */
  readonly charges: Map<object, { readonly bytes: number; references: number }>;
  bytes: number;
  peak: number;

  /** Set while `keepResult` runs a request. */
  archive?: IArchive;

  /** The last stamp of a forest and the last number of a request. */
  stamps: number;
  requests: number;

  /** The number of the last request before the present edition of the declarations, and before the one before it. */
  editions: { readonly before: number; readonly present: number };

  /** Whether declarations have gone since the last request, so that their answers go behind the next one. */
  isEdited: boolean;
}
