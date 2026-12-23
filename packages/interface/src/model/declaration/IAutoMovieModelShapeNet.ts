import type { IAutoMovieProfilePoint } from "../../geometry/primitive/IAutoMovieProfilePoint";
import type { IAutoMovieModelOutlinePoint } from "./IAutoMovieModelOutlinePoint";

/**
 * A drawn net of crossing strings in the plane of local X and Y: a tennis net, a
 * racket's string bed. It has no mass and no collider.
 *
 * @todo Waits for the engine's coupling of one joint coordinate to others by a
 *   ratio, a table or a closed loop. Then that coupling, or an element with a
 *   rule of repetition, replaces this type.
 */
export type IAutoMovieModelShapeNet =
  | IAutoMovieModelShapeNet.IMesh
  | IAutoMovieModelShapeNet.IBed;
export namespace IAutoMovieModelShapeNet {
  /** The strings of both kinds of net. */
  export interface IStrings {
    /** Discriminator. */
    type: "net";

    /**
     * A string's width in the net's plane, metres.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * A string's depth along Z, metres.
     *
     * @exclusiveMinimum 0
     */
    depth: number;

    /**
     * How far the columns stand before the rows along Z, metres, half of it to
     * either side of the plane; negative, the rows stand before the columns. Zero
     * when absent.
     */
    lap?: number;
  }

  /** A net knotted between four corners, with strings on its edges. */
  export interface IMesh extends IStrings {
    /**
     * The corners in order round the net. Rows run from the side between the last
     * and the first corner to the opposite side, and columns across them.
     *
     * @minItems 4
     * @maxItems 4
     */
    corners: readonly IAutoMovieProfilePoint[];

    /**
     * Greatest distance between neighbouring strings along the net's edges,
     * metres. Equal steps divide each pair of opposite edges.
     *
     * @exclusiveMinimum 0
     */
    pitch: number;
  }

  /** Strings strung across an opening, ending on its outline. */
  export interface IBed extends IStrings {
    /**
     * The convex opening. On an elliptic arc the strings end on the ellipse
     * itself, not on the edges it is drawn with.
     */
    outline: readonly IAutoMovieModelOutlinePoint[];

    /**
     * Strings along Y, at equal steps across the opening's width.
     *
     * @type uint32
     */
    columns: number;

    /**
     * Strings along X, at equal steps over the opening's height.
     *
     * @type uint32
     */
    rows: number;

    /** Lowers both ends of every row, as they enter a frame; level when absent. */
    seat?: ISeat;
  }

  /** The lowered end of a string. */
  export interface ISeat {
    /**
     * Length over which a row descends to its end, metres.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /** How far its end lies toward `-Z`, metres. */
    depth: number;
  }
}
