import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * What two places of the built model satisfy, which decides its `unknowns`.
 *
 * It is read as the parts are declared, before `stands` and `origin` move the whole. An
 * equation that no value within the ranges holds to 1e-9 m or rad is told with what is
 * missing. Where the equations contradict one another, the later ones give way, so
 * three feet of a chair stand on uneven ground and the fourth is named.
 *
 * A lowest point is an anchor's `farthest`. A foot of any shape therefore reaches the
 * floor with `{ type: "on", of: { part: "foot", farthest: { x: 0, y: -1, z: 0 } },
 * plane: { part: null } }`.
 */
export type IAutoMovieModelEquation =
  | IAutoMovieModelEquation.IMeet
  | IAutoMovieModelEquation.IDistance
  | IAutoMovieModelEquation.IOn
  | IAutoMovieModelEquation.IAngle
  | IAutoMovieModelEquation.IParallel;

export namespace IAutoMovieModelEquation {
  /** Two origins are one point. */
  export interface IMeet {
    type: "meet";
    of: IAutoMovieModelAnchor;
    with: IAutoMovieModelAnchor;
  }

  /** Two origins lie this far apart. */
  export interface IDistance {
    type: "distance";
    of: IAutoMovieModelAnchor;
    from: IAutoMovieModelAnchor;

    /**
     * Metres. Two places that meet take `meet`.
     *
     * @exclusiveMinimum 0
     */
    distance: number;
  }

  /** An origin lies on a plane. */
  export interface IOn {
    type: "on";
    of: IAutoMovieModelAnchor;

    /** The plane through this anchor, square to its `+Y`. */
    plane: IAutoMovieModelAnchor;

    /**
     * Height over the plane along its `+Y`, metres.
     *
     * @default 0
     */
    height?: number;
  }

  /** The `+Y` of two frames enclose an angle. */
  export interface IAngle {
    type: "angle";
    of: IAutoMovieModelAnchor;
    to: IAutoMovieModelAnchor;

    /**
     * Degrees. Frames that run along one line take `parallel`.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 180
     */
    angle: number;
  }

  /** The `+Y` of two frames run along one line, either way. */
  export interface IParallel {
    type: "parallel";
    of: IAutoMovieModelAnchor;
    to: IAutoMovieModelAnchor;
  }
}
