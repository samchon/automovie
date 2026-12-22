import type { IHumanLashRoot } from "./IHumanLashRoot";

/** One lid's lashes on the rest margin. */
export interface IHumanLashRow {
  /** The wearer's side. */
  side: "left" | "right";

  /** The lid. */
  row: "upper" | "lower";

  /** The lashes, medial to lateral. */
  roots: readonly IHumanLashRoot[];
}
