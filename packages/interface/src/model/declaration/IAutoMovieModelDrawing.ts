import type { IAutoMovieConstructionLoft, IAutoMovieConstructionView } from "../../construction";
import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieSweep } from "../../geometry/sweep/IAutoMovieSweep";
import type { IAutoMovieMeshGeometry } from "../IAutoMovieMeshGeometry";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelDrawingFinish } from "./IAutoMovieModelDrawingFinish";
import type { IAutoMovieModelDrawingTruncate } from "./IAutoMovieModelDrawingTruncate";
import type { IAutoMovieModelShapeTube } from "./IAutoMovieModelShapeTube";

/**
 * Replace the visible surface of a rigid part, or of one selected piece, in its local frame.
 *
 * The placement, material, joint, contact sites, mass and collision shapes
 * come from the original part. An unavailable or ambiguous target, a deforming
 * mesh or an invalid surface leaves the original drawing with a finding.
 */
export interface IAutoMovieModelDrawing {
  /**
   * Without a feature, any form but a cut is the surface of the whole part in the part's
   * own frame, however many cells the part has. Where the cells move or break away from each
   * other, every cell takes a finish in its own size, and any other form needs a feature.
   */
  readonly part: string | IAutoMovieModelAnchor.IPart;

  /** Without a selector a repeated part uses this drawing on every copy. */
  readonly copy?: "first" | "last";

  /**
   * Dimensions in metres along each piece's axes, or a finish in shares of the part.
   * Construction rims close in their section planes.
   */
  readonly form: IAutoMovieModelDrawing.IForm | IAutoMovieModelDrawingFinish;
}

export namespace IAutoMovieModelDrawing {
  export type IForm =
    | IAutoMovieConstructionLoft
    | IView
    | ISweep
    | IRevolve
    | IBevel
    | IGroup
    | IAutoMovieModelDrawingTruncate
    | IAutoMovieMeshGeometry;

  /**
   * Several closed bodies that show one part together, such as the rails, panels and
   * hinges of a leaf. They may touch or run into each other.
   */
  export interface IGroup {
    readonly type: "group";
    /** @minItems 1 */
    readonly bodies: readonly IBody[];
  }

  /**
   * One form of a group. Its place takes `offset`, `turn` and `reach` as an anchor does:
   * a bolt of a flange turns about the axis and then reaches out to its circle.
   */
  export interface IBody
    extends Pick<IAutoMovieModelAnchor, "offset" | "turn" | "reach"> {
    readonly form: Exclude<IForm, IAutoMovieModelDrawingTruncate>;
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

  /**
   * Turn a meridian about local Y, closing off-axis ends with flat discs. One that
   * ends at its first point is the wall of a hollow ring, such as a cup or a tyre.
   */
  export interface IRevolve {
    readonly type: "revolve";
    /**
     * Radius x and height y in metres, from bottom to top. A ring runs up its outside
     * and down its inside.
     *
     * @minItems 2
     */
    readonly profile: readonly IAutoMovieVector2[];

    /**
     * Part of the circle it covers, closed by a flat face at each end, as a fender, a hood
     * or a vault is; the whole circle when absent.
     */
    readonly arc?: IAutoMovieModelShapeTube.IArc;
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
