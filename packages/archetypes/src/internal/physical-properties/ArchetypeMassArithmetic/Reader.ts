import type { IDyadic } from "./IDyadic";

/**
 * The exact binary64 reader every exceptional calculation shares.
 */
export type Reader = (value: number) => IDyadic;
