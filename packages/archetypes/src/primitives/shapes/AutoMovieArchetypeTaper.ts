import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
  IAutoMovieVector3,
} from "@automovie/interface";

import { declareTaperConvex } from "../../internal/primitives/taper/declareTaperConvex";
import { declareTaperOval } from "../../internal/primitives/taper/declareTaperOval";
import { declareTaperSquare } from "../../internal/primitives/taper/declareTaperSquare";
import type { IAutoMovieArchetypeSolid } from "./IAutoMovieArchetypeSolid";

/** Lofted bodies whose full level sections change along local `+Y`. */
export namespace AutoMovieArchetypeTaper {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;
  type Middle = readonly [Measure, Measure];

  /** A local corner point as a tuple or bound vector. */
  export type Point =
    | readonly [Measure, Measure, Measure]
    | IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;

  /** One oval station, metres. Width is along X and depth along Z. */
  export interface IOvalStation {
    readonly y: Measure;
    readonly width: Measure;
    readonly depth: Measure;
    /** Place of the section centre in X and Z, metres; the axis when absent. */
    readonly middle?: Middle;
  }

  /** One square station without cut corners, metres. */
  export interface ISquareStation {
    readonly y: Measure;
    readonly width: Measure;
    readonly depth: Measure;
    readonly cut?: undefined;
    /** Place of the section centre in X and Z, metres; the axis when absent. */
    readonly middle?: Middle;
  }

  /** One square station with all four corners cut by `cut`, metres. */
  export interface ICutSquareStation {
    readonly y: Measure;
    readonly width: Measure;
    readonly depth: Measure;
    /** Length each corner loses along X and along Z, metres. */
    readonly cut: Measure;
    /** Place of the section centre in X and Z, metres; the axis when absent. */
    readonly middle?: Middle;
  }

  /** Stations of a square taper, each with cut corners or none. */
  export type ISquareStations =
    | readonly [ISquareStation, ISquareStation, ...ISquareStation[]]
    | readonly [ICutSquareStation, ICutSquareStation, ...ICutSquareStation[]];

  /** A non-round held stretch of a taper, metres and palm direction. */
  export interface IHandle {
    /** Height of the middle of the held length, metres. */
    readonly at: Measure;
    /** Held length along `+Y`, metres. */
    readonly length: Measure;
    /** Handhold radius, metres. */
    readonly radius: Measure;
    /** Direction from the handle to the palm in the part's axes. */
    readonly palm: readonly [Measure, Measure, Measure];
  }

  /** A handle that states the section's place beside the axis. */
  export interface IMiddleHandle extends IHandle {
    readonly middle?: Middle;
  }

  /** A handle of a square taper that states the section's place beside the axis. */
  export interface ISquareHandle extends IHandle {
    readonly middle?: Middle;
  }

  /** Inputs of one oval taper along the part's `+Y`. */
  export interface IOvalInput extends IAutoMovieArchetypeSolid {
    readonly stations: readonly [IOvalStation, IOvalStation, ...IOvalStation[]];
    readonly handles?: Readonly<Record<string, IMiddleHandle>>;
    /** End that carries the mount. `"bottom"` when absent. */
    readonly by?: "bottom" | "top";
  }

  /** Inputs of one square taper along the part's `+Y`. */
  export interface ISquareInput extends IAutoMovieArchetypeSolid {
    readonly stations: ISquareStations;
    readonly handles?: Readonly<Record<string, ISquareHandle>>;
    /** End that carries the mount. `"bottom"` when absent. */
    readonly by?: "bottom" | "top";
  }

  /** Inputs of one convex-hull body from corner points. */
  export interface IConvexInput extends IAutoMovieArchetypeSolid {
    readonly points: readonly Point[];
    readonly handles?: Readonly<Record<string, IMiddleHandle>>;
    /** End that carries the bounds-aligned mount. `"bottom"` when absent. */
    readonly by?: "bottom" | "top";
  }

  /** Declare an oval taper from equal-corner elliptical stations. */
  export function oval(input: IOvalInput): IAutoMoviePartLeaf {
    return declareTaperOval(input);
  }

  /** Declare a square taper with optional cut corners and section middles. */
  export function square(input: ISquareInput): IAutoMoviePartLeaf {
    return declareTaperSquare(input);
  }

  /** Declare a convex-hull body from corner points with bounds-aligned mounts and handles. */
  export function convex(input: IConvexInput): IAutoMoviePartLeaf {
    return declareTaperConvex(input);
  }
}
