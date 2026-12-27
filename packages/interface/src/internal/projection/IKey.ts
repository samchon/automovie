import type { IName } from "./IName";

/** Observe branch-specific keys without reading a whole union. */
export type IKey<Value> = Value extends readonly unknown[]
  ? number | "length"
  : Value extends object ? IName<Value, keyof Value> : never;
