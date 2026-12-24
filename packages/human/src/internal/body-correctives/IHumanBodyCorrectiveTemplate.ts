import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

import type { IHumanBodyWeightRows } from "../body-weights/IHumanBodyWeightRows";
import type { IHumanBodyWeightSource } from "../body-weights/IHumanBodyWeightSource";

/** The corrective network on its template, which every skin shares. */
export interface IHumanBodyCorrectiveTemplate {
  /** The template's joints without its twist joints, parents first. */
  readonly joints: readonly IHumanBodyWeightSource.IJoint[];

  /** For each joint of the stored template, the entry of `joints` it folds into. */
  readonly folds: readonly number[];

  /** The template's weights by `joints`. */
  readonly rows: IHumanBodyWeightRows;

  /** The template's triangles. */
  readonly indices: readonly number[];

  /** The network. Its blend lists the stored template's joints, twists and all. */
  readonly network: IAutoMovieMeshSkinCorrectives.INetwork;
}
