import type { IAutoMovieConstructionLoft, IAutoMovieConstructionView } from "../../construction";
import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieSweep } from "../../geometry/sweep/IAutoMovieSweep";
import type { IAutoMovieMeshGeometry } from "../IAutoMovieMeshGeometry";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * Replace the visible surface of one rigid piece in its own local frame.
 *
 * The placement, material, joint, contact sites, mass and collision shapes
 * come from the original part. An unavailable or ambiguous target, a deforming
 * mesh or an invalid surface leaves the original drawing with a finding.
 */
export interface IAutoMovieModelDrawing {
  /** Select a feature on a multi-piece part unless the form applies to every cell. */
  readonly part: string | IAutoMovieModelAnchor.IPart;

  /** Without a selector a repeated part uses this drawing on every copy. */
  readonly copy?: "first" | "last";

  /** Metres in the selected piece's axes. Construction rims close in their section planes. */
  readonly form: IAutoMovieModelDrawing.IForm;
}

export namespace IAutoMovieModelDrawing {
  export type IForm =
    | IAutoMovieConstructionLoft
    | IView
    | ISweep
    | IRevolve
    | IBevel
    | ITruncate
    | IAutoMovieMeshGeometry;

  /**
   * Trim the corners of each selected convex cell in its own frame.
   * Keep a vertex that alone sets an axial extreme. Without a feature, apply
   * this cut to every cell of the part. An invalid cut keeps the source drawing.
   */
  export interface ITruncate {
    readonly type: "truncate";
    /**
     * Fraction of each edge cut back from each end.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 0.5
     */
    readonly share: number;
  }

  /** Use the construction view with optional sampling overrides. */
  export interface IView extends Omit<IAutoMovieConstructionView, "order" | "samples"> {
    /** Omission uses the minimum periodic order that preserves the four extrema. */
    readonly order?: number;
    /** Omission uses the drawn arc deviation at the greatest stated half span. */
    readonly samples?: number;
  }

  /** Carry the profile along its spine and close both ends. */
  export interface ISweep {
    readonly type: "sweep";
    readonly sweep: IAutoMovieSweep;
  }

  /** Turn a meridian about local Y, closing off-axis ends with flat discs. */
  export interface IRevolve {
    readonly type: "revolve";
    /**
     * Radius x and height y in metres, from bottom to top.
     *
     * @minItems 2
     */
    readonly profile: readonly IAutoMovieVector2[];
  }

  /** Box centred at the origin with each edge cut back equally on both faces. */
  export interface IBevel {
    readonly type: "bevel";
    /** Full size along X in metres. */
    readonly width: number;
    /** Full size along Y in metres. */
    readonly height: number;
    /** Full size along Z in metres. */
    readonly depth: number;
    /**
     * Cut in metres, less than half the shortest side.
     *
     * @exclusiveMinimum 0
     */
    readonly inset: number;
  }
}
