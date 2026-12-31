import type { IAnswer } from "./IAnswer";
import type { IArchiveRow } from "./IArchiveRow";
import type { IBasis } from "./IBasis";
import type { IRead } from "./IRead";
import type { IRecord } from "./IRecord";
import type { createReadTable } from "./createReadTable";

/** The answers of an earlier process, and those that are asked for while a result is kept. */
export interface IArchive {
  /** First live generation read for each entry contributing to this result. */
  readonly sources: Map<string, object | number>;

  /** One ordinal space for matching stored rows with current answers. */
  readonly table: ReturnType<typeof createReadTable>;

  /** A shared read is checked once in a given immutable forest. */
  checked?: { readonly stamp: number; readonly results: Map<IRead, boolean> };

  /** What was stored, by `archiveKey`. Two entries can ask one input with other declarations. */
  readonly saved: ReadonlyMap<string, IArchiveRow[]>;

  /** Resolve conflicting duplicates once, when this query is first requested. */
  readonly lookup?: (key: string) => IArchiveRow[] | undefined;

  /** What the result was made from, each answer once by `rowKey`. */
  readonly asked: Map<string, Omit<IArchiveRow, "answer"> & { readonly answer: IAnswer }>;

  /** Graph revisions already collected in the current forest. */
  readonly noted: Map<IRecord, number>;

  /** What the records of one state of the declarations rest on, each looked through once. */
  bases: {
    readonly stamp: number;
    readonly graphVersion?: number;
    readonly traced?: boolean;
    readonly known: Map<IRecord, IBasis>;
  };

  /** Reasons why stored rows were refused during restoration. */
  readonly refused: string[];

  /** Stored rows whose answer bytes passed validation during this keep call. */
  readonly validated: WeakSet<IArchiveRow>;
}
