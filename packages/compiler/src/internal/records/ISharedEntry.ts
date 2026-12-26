import type { IAnswer } from "./IAnswer";

/** One cached invariant answer held inside a caller-owned shared store. */
export interface ISharedEntry {
  /** Composite key of query name, code version and exact input version. */
  readonly key: string;

  /** Stored answer. Plain answers are frozen or cloned on read; opaque answers are shareable. */
  readonly answer: IAnswer;

  /** Estimated byte charge against the shared store's capacity. */
  readonly bytes: number;

  /** SIEVE visited bit and doubly-linked queue pointers. */
  visited: boolean;
  newer?: ISharedEntry;
  older?: ISharedEntry;
}
