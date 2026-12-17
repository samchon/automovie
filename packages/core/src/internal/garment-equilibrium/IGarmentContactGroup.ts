import type { IGarmentContactRow } from "./IGarmentContactRow";

/** Contact constraints coupled through at least one free corner. */
export interface IGarmentContactGroup {
  readonly vertices: Set<number>;
  readonly rows: IGarmentContactRow[];
}
