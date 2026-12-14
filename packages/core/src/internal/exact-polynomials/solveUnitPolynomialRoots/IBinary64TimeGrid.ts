/** Conversions between binary64 values and their grid indices. */
export interface IBinary64TimeGrid {
  index(t: number): bigint;
  time(index: bigint): number;
}
