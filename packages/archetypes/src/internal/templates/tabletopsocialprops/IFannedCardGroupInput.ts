import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { Measure } from "./Measure";
import type { Surface } from "./Surface";

/** Inputs for a counted stack of playing cards coupled into a fan. */
export interface IFannedCardGroupInput {
  readonly stock: IAutoMoviePartLeaf;
  readonly back: IAutoMoviePartLeaf;
  readonly thick: Measure;
  readonly pivotX: Measure;
  readonly pivotZ: Measure;
  readonly fanName: "fan" | "fanPivot";
  readonly fanTurn: Measure;
  readonly cards: number;
  readonly reason: string;
  readonly topSites?: Readonly<Record<string, Surface>>;
}
