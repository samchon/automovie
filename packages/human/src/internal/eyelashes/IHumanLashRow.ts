import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLashRoot } from "./IHumanLashRoot";

/** One lid's lashes on the rest margin. */
export interface IHumanLashRow {
  /** The wearer's side. */
  side: "left" | "right";

  /** The lid. */
  row: "upper" | "lower";

  /** Centre of the eye on the rest skin, metres. */
  eye: AutoMovieVector3Tuple;

  /** Length of the front edge that carries lashes, metres. */
  span: number;

  /** The lashes, medial to lateral. */
  roots: readonly IHumanLashRoot[];

  /** Orders of the lashes that pierce the skin at every pitch that was tried. */
  piercing: readonly number[];
}
