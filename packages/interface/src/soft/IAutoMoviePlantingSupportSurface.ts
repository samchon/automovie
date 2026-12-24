import type { IAutoMoviePlantingSupportFace } from "./IAutoMoviePlantingSupportFace";

/** Support patch assigned to a logical space. */
export interface IAutoMoviePlantingSupportSurface extends IAutoMoviePlantingSupportFace {
  /** Discriminator. */
  kind: "surface";

  /** Support-patch id inside the owning environment. */
  surface: string;
}
