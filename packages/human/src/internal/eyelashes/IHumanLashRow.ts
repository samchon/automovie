import type { IHumanLashLaw } from "./IHumanLashLaw";
import type { IHumanLashRoot } from "./IHumanLashRoot";

/** One lid's lashes on the rest margin. */
export interface IHumanLashRow {
  /** The wearer's side. */
  side: "left" | "right";

  /** The lid. */
  row: "upper" | "lower";

  /** The row's law. */
  law: IHumanLashLaw.IRow;

  /** Rest length of the ciliary line between the canthi, metres. */
  margin: number;

  /** Rest arc interval carrying lashes, from the medial canthus, metres. */
  span: readonly [number, number];

  /**
   * Roots within 1 mm of the middle of the ciliary line, the central 2 mm
   * window in which lashes are counted clinically.
   */
  central: number;

  /** The longest lash, metres. */
  longest: number;

  /** The lashes, medial to lateral. */
  roots: readonly IHumanLashRoot[];
}
