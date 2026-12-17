import type { ISkirtContactRow } from "./ISkirtContactRow";

/** Contact constraints coupled through at least one free corner. */
export interface ISkirtContactGroup {
  readonly vertices: Set<number>;
  readonly rows: ISkirtContactRow[];
}
