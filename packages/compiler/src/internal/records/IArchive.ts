import type { IAnswer } from "./IAnswer";
import type { IArchiveRow } from "./IArchiveRow";
import type { IBasis } from "./IBasis";
import type { IRecord } from "./IRecord";

/** The answers of an earlier process, and those that are asked for while a result is kept. */
export interface IArchive {
  /** What was stored, by `archiveKey`. Two entries can ask one input with other declarations. */
  readonly saved: ReadonlyMap<string, IArchiveRow[]>;

  /** What the result was made from, each answer once by `rowKey`. */
  readonly asked: Map<string, Omit<IArchiveRow, "answer"> & { readonly answer: IAnswer }>;

  /** The records that were noted, with the version that they held. */
  readonly noted: Map<IRecord, string>;

  /** What the records of one state of the declarations rest on, each looked through once. */
  bases: {
    readonly stamp: number;
    readonly known: Map<IRecord, IBasis>;
  };

  /** Reasons why stored rows were refused during restoration. */
  readonly refused: string[];

  /** Stored rows whose answer bytes passed validation during this keep call. */
  readonly validated: WeakSet<IArchiveRow>;
}
