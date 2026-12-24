import type { IAutoMovieMaterial } from "../../material/IAutoMovieMaterial";
import type { AutoMovieSoftAnalysisStatus } from "../../soft/AutoMovieSoftAnalysisStatus";
import type { IAutoMovieSoftBodySurface } from "../../soft/IAutoMovieSoftBodySurface";

/**
 * Plain soft prop data for one film instant, supplied by the performance host.
 * The surface holds world-metre coordinates and carries its solver step.
 */
export interface IAutoMovieRenderSoftPropFrame {
  /**
   * Stable identity of the performance subject, distinct from the reusable
   * domain id.
   */
  subject: string;

  /** The engine's projection at the supplied instant. */
  surface: IAutoMovieSoftBodySurface;

  /** The producer's outcome for this state. */
  status: AutoMovieSoftAnalysisStatus;

  /** What the particles describe; a surface when absent. */
  shape?: IAutoMovieRenderSoftPropFrame.ISurface | IAutoMovieRenderSoftPropFrame.ILine;

  /** The material it is drawn with; the renderer's plain cloth when absent. */
  material?: IAutoMovieMaterial;
}

/** The shapes of {@link IAutoMovieRenderSoftPropFrame}. */
export namespace IAutoMovieRenderSoftPropFrame {
  /** The surface's own triangles, such as a cloth, a flag or a sail. */
  export interface ISurface {
    /** Discriminator. */
    type: "surface";
  }

  /** The surface's vertices in order along one line, such as a rope or a lace. */
  export interface ILine {
    /** Discriminator. */
    type: "line";

    /**
     * Radius of the round section, metres: one for the whole line, or one for
     * each vertex, of which some may be zero, such as the tip of a tail.
     *
     * @exclusiveMinimum 0
     */
    radius: number | readonly number[];
  }
}
