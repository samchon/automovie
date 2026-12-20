import type { IAutoMovieSceneDisplay } from "../../scene/IAutoMovieSceneDisplay";
import type { IAutoMovieSemanticMask } from "./IAutoMovieSemanticMask";

/** A built scene and the palette its structural mask pass must paint it with. */
export interface IAutoMovieSemanticMaskBinding {
  /** The design the scene was built from, in its own declaration order. */
  design: IAutoMovieSceneDisplay;

  /** Palette derived from the same production. */
  mask: IAutoMovieSemanticMask;
}
