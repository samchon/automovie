import type { ITinsPart } from "./ITinsPart";

/** The `TINS`. */
export interface ITins {
  count: number;
  parts: readonly Readonly<ITinsPart>[];
}
