import type { IAutoMovieFilmOptics } from "../../cinematics/IAutoMovieFilmOptics";
import type { IAutoMovieFilmShading } from "../../cinematics/IAutoMovieFilmShading";

/**
 * The passes a directly rendered film's stage draws at one raster and the GPU
 * targets each one holds.
 *
 * `AutoMovieCoreFilmPass.plan` makes it. The render inventory prices its
 * targets and the renderer allocates them, so neither derives a size of its
 * own. A pass is present only when the film asks for it.
 */
export interface IAutoMovieFilmPassPlan {
  /**
   * Passes in this order: response, samples, occlusion, probes and medium. The
   * response is always present.
   */
  passes: IAutoMovieFilmPassPlan.IPass[];
}
export namespace IAutoMovieFilmPassPlan {
  /** What one second, or the most demanding second, asks of the stage. */
  export interface IProps {
    /** The camera response. */
    optics: IAutoMovieFilmOptics;

    /** The indirect light; absent asks for none. */
    shading?: IAutoMovieFilmShading;

    /** Whether the scene carries a participating medium. */
    medium: boolean;

    /**
     * Raster width in pixels.
     *
     * @type uint
     * @minimum 1
     */
    width: number;

    /**
     * Raster height in pixels.
     *
     * @type uint
     * @minimum 1
     */
    height: number;
  }

  /** One stage of the film, its targets and what it draws in one frame. */
  export interface IPass {
    /** The render inventory owner the pass is priced under. */
    owner:
      | "render-pass:film-response"
      | "render-pass:film-samples"
      | "render-pass:film-occlusion"
      | "render-pass:film-probes"
      | "render-pass:film-medium";

    /** The setting that asks for the pass. */
    source: string;

    /** Targets in allocation order. */
    targets: ITarget[];

    /**
     * Scene renders the pass adds to the one every frame draws.
     *
     * @type uint
     */
    scenes: number;

    /**
     * Full-frame quads the pass draws.
     *
     * @type uint
     */
    quads: number;
  }

  /** One colour target and the depth attached to it. */
  export interface ITarget {
    /** What the pass keeps in the target. */
    name:
      | "linear"
      | "glareLevel"
      | "glareAcross"
      | "glareOutput"
      | "sampleSum"
      | "occlusionNormal"
      | "occlusionRaw"
      | "occlusionVisibility"
      | "probeFaces"
      | "probeGrid"
      | "medium";

    /**
     * Width in texels.
     *
     * @type uint
     * @minimum 1
     */
    width: number;

    /**
     * Height in texels.
     *
     * @type uint
     * @minimum 1
     */
    height: number;

    /** Colour format. */
    format: "rgba16f" | "rgba32f";

    /**
     * The depth attachment: a texture a later pass reads, a buffer only the
     * target's own draw tests, or none.
     */
    depth: "texture" | "buffer" | null;
  }
}
