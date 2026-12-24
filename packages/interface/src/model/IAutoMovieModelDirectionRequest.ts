import type { IAutoMovieVector3 } from "../geometry";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/**
 * Measure directions in the posed model frame.
 *
 * Resolve every direction at the same joint coordinates. An absent one of several parts
 * is an error, and the point is that of the others. An unprepared site, coincident
 * endpoints and a vanishing projection give no direction.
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

  export interface IAxis {
    readonly site: string;
    readonly axis: "x" | "y" | "z";
  }

  export interface IBetween {
    readonly from: Point;
    readonly to: Point;
  }

  /** A location in the selected model pose. */
  export type Point = ISite | IOrigin | ICenter | IFixed | IBounds | IMass;

  export interface ISite {
    /** Joint or site frame origin. */
    readonly site: string;
    /**
     * First extent share.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly u?: number;
    /**
     * Second extent share.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly v?: number;
    /** Local offset in metres after selecting the extent shares. */
    readonly offset?: Readonly<Partial<IAutoMovieVector3>>;
  }

  export interface IFixed {
    /** Model metres. Omitted coordinates are zero. */
    readonly at: Readonly<Partial<IAutoMovieVector3>>;
  }

  export interface IBounds {
    /** Part ids, or null for the entire model. */
    readonly parts: readonly string[] | null;
    /** Select a side of the posed model-axis bounds. Omitted axes use the center. */
    readonly align?: Readonly<Partial<Record<"x" | "y" | "z", "min" | "center" | "max">>>;
  }

  export interface IMass {
    /** Require a resolved center of mass in the selected pose. */
    readonly centreOfMass: true;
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
