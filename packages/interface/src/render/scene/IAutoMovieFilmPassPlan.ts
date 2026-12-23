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
   * Passes in the order they are planned. The one that forms the final picture
   * is always present.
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
    /**
     * Identity of the pass, one per plan, and the owner the render inventory
     * prices it under, such as `render-pass:film-samples`.
     */
    owner: string;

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
    /** What the pass keeps in the target, such as `sampleSum`. */
    name: string;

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
