import type { IAutoMoviePlantingSupportFace } from "./IAutoMoviePlantingSupportFace";

/** Visible environment element carrying the planting. */
export interface IAutoMoviePlantingSupportElement extends IAutoMoviePlantingSupportFace {
  /** Discriminator. */
  kind: "element";

  /** Element id inside the owning environment. */
  element: string;
}
