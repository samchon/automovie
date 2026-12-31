import type { IAutoMovieCompilerContentKey } from "@automovie/interface";

import type { IAnswer } from "./IAnswer";
import type { IEdge } from "./IEdge";
import type { IQuery } from "./IQuery";
import type { IReadScope } from "./IReadScope";

/** What stands under one computation, one view and one identity. It holds one version. */
export interface IRecord {
  readonly query: IQuery;
  readonly entry: string;

  /** Its address. Null for one that only edges name. */
  address: string | null;

  /** The address of the unit of which it holds a further version. Null for every other record. */
  beside: string | null;

  /** The input as a text or a digest. */
  version: string;

  /** The input: a copy, except the parts that are kept answers. */
  key: IAutoMovieCompilerContentKey<unknown>;

  /** Owned non-kept input objects still tracked for newly-kept overlap on revalidation. */
  inputObjects?: ReadonlySet<object>;

  /** `IStore.keptIds` when `inputObjects` was last looked through. Until it grows, none of them became kept. */
  inputScanned?: number;

  /** Address, input version and overlap index, independent of the payload. */
  metadataBytes?: number;

  /** What was read, in order. Empty: right for every state of the declarations. */
  edges: readonly IEdge[];

  /** Whether any read in this graph can expose a finding on an inline root. */
  inlineAdmissions?: boolean;

  /** The query consumes dependency identity, so equal child values alone cannot validate it. */
  observesTrace?: boolean;

  /** A recovered exception left no complete proof for a later request. */
  retry?: boolean;

  /** The live invariant answers that read nothing and that its computation asked for. */
  lent: IRecord[];

  /** Order-independent digest of invariant reads. Null means some evidence was lost. */
  loanTrace?: string | null;

  /** Surviving parent records retaining this invariant record in `parent.lent`, mapped to its slot index. */
  lenders?: Map<IRecord, number>;

  /** Null before the first run and after it was dropped. */
  answer: IAnswer | null;

  /** Last usable value across a failed edit. Never part of the answer or its proof. */
  hint?: {
    readonly value: unknown;
    readonly owners: ReadonlyMap<object, number>;
  };

  /** What the answer was when it was dropped. Null when nobody can tell. */
  digest: string | null;

  /** Number of the answer. Only an answer that differs gets a new one. */
  serial: number;

  /** Monotonic counter incremented whenever `edges` is replaced, independent of answer equality. */
  trace: number;

  /** Sealed dependency of a restored answer, before its reads were flattened. */
  restoredDependency?: string;

  /** A descendant may acquire new reads without changing its answer or the forest. */
  depCache?: {
    readonly stamp: number;
    readonly trace: number;
    readonly invariant?: boolean;
    readonly complete: boolean;
    readonly digest: string | null;
  };

  /** Stamp of the forest in which it was last found right. */
  verified: number;

  /**
   * Salsa durability tier of this record (`0` low, `1` medium, `2` high, `3` invariant).
   * Records with tier `1` or `2` validate in O(1) when no declaration of `>= tier` changed.
   */
  durability: 0 | 1 | 2 | 3;

  /** Transitive member/collection identity scope for O(1) sparse validation, or `null`. */
  scope: IReadScope | null;

  /** Effective shared-store installation scope propagated from this query and its lent children. */
  installation: string;

  /** Number of the last request that used it. */
  used: number;

  /** How many edges of other records name it. */
  readers: number;

  /**
   * The objects of a frozen answer that lead to something mutable. Only these are copied for
   * a caller outside. Null when the answer is not frozen and is copied whole.
   */
  spine: ReadonlySet<object> | null;

  /** Whether it is being tested or run. */
  busy: boolean;

  /** Whether it was given up and must not be used again. */
  released: boolean;

  /** What it holds in memory. */
  readonly owners: {
    input: ReadonlyMap<object, number>;
    edges: ReadonlyMap<object, number>;
    answer: ReadonlyMap<object, number>;
  };
}
