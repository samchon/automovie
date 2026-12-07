import type { PhysicalContactTargetRowList } from "./PhysicalContactTargetRowList";

/**
 * Named shapes of `IPrepared`.
 */
/**
 * One bounded point's id and its linearized rows.
 */
export interface IPreparedContactPoint {
  id: string;
  rows: PhysicalContactTargetRowList;
}
