import type { IAutoMovieColor } from "../../color/IAutoMovieColor";
import type { IAutoMovieHumanMaterialCoordinate } from "./IAutoMovieHumanMaterialCoordinate";

/**
 * Decorative layers on the exposed skin. In linear RGB, blend the base over
 * measured pigmentation, then the undertone. Apply natural marks and finally
 * the patterns in list order. Each colour's alpha is its opacity (null means
 * opaque). The eyes, skeleton, contact surface and garment fit stay unchanged.
 */
export interface IAutoMovieHumanSkinPaint {
  /** Colour over the natural skin, omitted to keep it. */
  base?: IAutoMovieColor;

  /** Tint over the resulting base. */
  undertone?: IAutoMovieColor;

  /** Ellipses projected onto the neutral surface and carried with it. */
  patterns?: readonly IAutoMovieHumanSkinPaint.IPattern[];
}

export namespace IAutoMovieHumanSkinPaint {
  /** A single tattoo stroke, or one cell of a repeating pattern. */
  export interface IPattern {
    /** Centre. The owner names the exact part and side. */
    at: IAutoMovieHumanMaterialCoordinate;

    /** Additional owners, including blend regions, to cross at a join. */
    across?: readonly string[];

    /** Positive full width on the tangent plane at the centre, in millimetres. */
    widthMm: number;

    /** Positive full height on that plane, in millimetres. */
    heightMm: number;

    /**
     * Radians counterclockwise as seen from outside. At zero the height
     * follows projected rest +Y (rest +X at a pole). Omitted, zero.
     */
    angle?: number;

    /** Ink over earlier colours. Omit for relief alone. */
    color?: IAutoMovieColor;

    /**
     * Signed central height in millimetres for shading alone. Omitted, zero.
     *
     * @minimum -5
     * @maximum 5
     */
    reliefMm?: number;

    /** Tile facing skin in staggered rows one cell high. Omit for one ellipse. */
    repeat?: IRepeat;
  }

  /** Independent occupancy of cells addressed by row and column. */
  export interface IRepeat {
    /**
     * Explicit seed shared across poses and mesh resolutions.
     *
     * @type uint32
     */
    seed: number;

    /**
     * Probability of drawing each cell, from zero to one.
     *
     * @minimum 0
     * @maximum 1
     */
    density: number;
  }
}
