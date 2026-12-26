import type { IAnswer } from "./IAnswer";
import type { ISieved } from "./ISieved";

/** One cached invariant answer held inside a caller-owned shared store. */
export interface ISharedEntry extends ISieved<ISharedEntry> {
  /** Composite key of query name, code version and exact input version. */
  readonly key: string;

  /** Stored answer. Plain answers are frozen or cloned on read; opaque answers are shareable. */
  readonly answer: IAnswer;

  /** Bytes of the entry alone, which no other one can share. */
  readonly bytes: number;

  /** The objects that hold the bytes of the answer. Several entries can hold one. */
  readonly owners: ReadonlyMap<object, number>;
}
