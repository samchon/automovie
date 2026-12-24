import type { IAutoMovieCompiledShotSource } from "../../production/shot/IAutoMovieCompiledShotSource";
import type { IAutoMovieRenderTextureResidency } from "../material/IAutoMovieRenderTextureResidency";
import type { IAutoMovieRenderTextureSource } from "../material/IAutoMovieRenderTextureSource";
import type { IAutoMovieRenderDrawable } from "./IAutoMovieRenderDrawable";
import type { IAutoMovieRenderSoftPanel } from "./IAutoMovieRenderSoftPanel";
import type { IAutoMovieRenderWaterBody } from "./IAutoMovieRenderWaterBody";

/**
 * Data and callback contracts shared by the RenderSubjectOfShot operations.
 *
 * @todo Waits for the engine's new formations, garments and effects. Then a
 *   list of drawables with their owner and cost replaces the kinds here.
 */
export namespace IAutoMovieRenderSubjectOfShot {
  /**
   * Read a compiled shot as a render subject.
   *
   * The canonical compiled-shot adapter uses this field projection and derives
   * the artifact's simulated drawable rows. Other callers must supply those
   * rows explicitly; omitted supplemental arrays become empty. Texture upload
   * and residency facts come from the capture host, rather than the compiled
   * artifact.
   */
  export interface IProps {
    /** Fully builder-owned shot artifact. */
    compiled: IAutoMovieCompiledShotSource;
    /** Declared water bodies, if the production has any. */
    waterBodies?: readonly IAutoMovieRenderWaterBody[];
    /** Declared cloth panels, if the production has any. */
    softBodies?: readonly IAutoMovieRenderSoftPanel[];
    /** Anything else the shot draws, such as its planting clusters. */
    drawables?: readonly IAutoMovieRenderDrawable[];
    /** Known texture dimensions, if the caller resolved the assets. */
    textures?: readonly IAutoMovieRenderTextureSource[];
    /** Other live scopes and context-retained texture storage, when not fresh. */
    textureResidency?: IAutoMovieRenderTextureResidency;
  }
}
