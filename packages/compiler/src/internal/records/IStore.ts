import type { IAutoMovieCompilerExecution } from "../../session";
import type { IArchiving } from "./IArchiving";
import type { IKept } from "./IKept";
import type { IQuery } from "./IQuery";
import type { IRecord } from "./IRecord";

/** Everything that a session keeps between its requests. */
export interface IStore {
  /** Bytes. Infinity: nothing is dropped until the session closes. */
  readonly capacity: number;
  readonly observe?: IAutoMovieCompilerExecution.Observe;
  readonly queries: Map<string, IQuery>;

  /** Objects that belong to a running request and may stand in no answer. */
  readonly handles: WeakSet<object>;

  /** The records by their address. */
  readonly records: Map<string, IRecord>;

  /** The further versions of an address that the last request for it used. All of them read nothing. */
  readonly beside: Map<string, Set<IRecord>>;

  /** The values of plain answers. */
  readonly kept: WeakMap<object, IKept>;

  /** What is held in memory, each object once. */
  readonly charges: Map<object, { readonly bytes: number; references: number }>;
  bytes: number;
  peak: number;

  /** The last stamp of a forest and the last number of a request. */
  stamps: number;
  requests: number;

  /** The queue of answers that may be dropped, and where the hand stands in it. */
  newest?: IRecord;
  oldest?: IRecord;
  hand?: IRecord;
  queued: number;

  /** The product that is prepared now. Absent, nothing is saved and nothing restored. */
  archiving?: IArchiving;
}
