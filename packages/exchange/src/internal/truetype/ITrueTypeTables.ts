import type { ITableRecord } from "./ITableRecord";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";

/** The directory of one font with a checked reader for each table. */
export interface ITrueTypeTables {
  /** Reader over the whole font. */
  readonly reader: ITrueTypeBytes;

  /** Records by table tag. */
  readonly records: ReadonlyMap<string, ITableRecord>;

  /** Open a present table that has at least the given number of bytes. */
  readonly open: (name: string, minimum: number) => ITrueTypeBytes;
}
