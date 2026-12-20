import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/**
 * Measure directions in the posed model frame.
 *
 * Refuse unprepared sites, absent parts, coincident endpoints and vanishing
 * projections. Resolve every direction at the same joint coordinates.
 */
export interface IAutoMovieModelDirectionRequest {
  readonly type: "direction";
  readonly state: IAutoMovieModelReader.IState;
  readonly from: IAutoMovieModelDirectionRequest.Direction;
  /** Omit to read the unit vector alone. */
  readonly to?: IAutoMovieModelDirectionRequest.Direction;
  /** Project both directions onto the plane normal to this axis. Requires to. */
  readonly around?: IAutoMovieModelDirectionRequest.Direction;
}

export namespace IAutoMovieModelDirectionRequest {
  /** A positive model axis, a posed frame axis or a directed segment. */
  export type Direction = "x" | "y" | "z" | IAxis | IBetween;

  export interface IAxis extends ISite {
    readonly axis: "x" | "y" | "z";
  }

  export interface IBetween {
    readonly from: ISite | IOrigin | ICenter;
    readonly to: ISite | IOrigin | ICenter;
  }

  export interface ISite {
    /** Joint or site frame origin. */
    readonly site: string;
  }

  export interface IOrigin {
    /** Part frame origin. */
    readonly part: string;
  }

  export interface ICenter {
    /** Center of the named part's posed model-axis bounds. */
    readonly center: string;
  }
}
