import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import { declareOutlineArc } from "../../internal/primitives/outline/declareOutlineArc";
import { declareOutlineBore } from "../../internal/primitives/outline/declareOutlineBore";
import { declareOutlineMirror } from "../../internal/primitives/outline/declareOutlineMirror";
import { declareOutlineOval } from "../../internal/primitives/outline/declareOutlineOval";
import { declareOutlinePolygon } from "../../internal/primitives/outline/declareOutlinePolygon";
import { declareOutlineRectangle } from "../../internal/primitives/outline/declareOutlineRectangle";

/** Planar rings in the local X and Y axes, counterclockwise from above `+Z`. */
export namespace AutoMovieArchetypeOutline {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** A corner of a rectangle in its plane at `[x, y]`. */
  export type Middle = readonly [Measure, Measure];

  /** Corners of an outline in local X and Y, metres. */
  export type Ring = readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelOutlinePoint,
    string
  >[];

  /** A corner radius, or its two half axes across the side and up the side, metres. */
  export type CornerSize = Measure | readonly [Measure, Measure];

  /** One size for all four corners, or a size or sharp corner at each named corner. */
  export type Corner =
    | CornerSize
    | Readonly<Partial<Record<"upperLeft" | "upperRight" | "lowerRight" | "lowerLeft", CornerSize>>>;

  /** Sizes of a rectangle with rounded corners, in metres. */
  export interface IRectangle {
    readonly width: Measure;
    readonly height: Measure;
    readonly corner?: Corner;
    /** Centre of the ring in its plane, `[x, y]`; the origin when absent. */
    readonly middle?: Middle;
  }

  /** Full sizes of an ellipse in metres. */
  export interface IOval {
    readonly width: Measure;
    readonly height: Measure;
    /** Centre of the ring in its plane, `[x, y]`; the origin when absent. */
    readonly middle?: Middle;
  }

  /** A regular polygon by its count and the distance across its flats in metres. */
  export interface IPolygon {
    /** Whole number of equal sides. */
    readonly sides: Measure;
    /** Distance between opposite flats, or twice the middle-to-flat distance with an odd count. */
    readonly across: Measure;
    /** Centre of the ring in its plane, `[x, y]`; the origin when absent. */
    readonly middle?: Middle;
  }

  /** A polygon round a free circle by its diameter in metres. */
  export interface IBore {
    readonly diameter: Measure;
    /** Centre of the ring in its plane, `[x, y]`; the origin when absent. */
    readonly middle?: Middle;
  }

  /** Part of an ellipse around its middle, from one angle to another in degrees. */
  export interface IArc {
    readonly width: Measure;
    readonly height: Measure;
    /** First angle, degrees counterclockwise from `+X` on the circle the ellipse is stretched from. */
    readonly from: Measure;
    /** Last angle, degrees, at most a turn away; below `from` it runs clockwise. */
    readonly to: Measure;
    /** Centre of the ring in its plane, `[x, y]`; the origin when absent. */
    readonly middle?: Middle;
    /** Straight edges the arc is drawn with. */
    readonly segments?: Measure;
    /** What lies on the ellipse: the corners, or the middles of the edges. */
    readonly touch?: "vertex" | "face";
  }

  /** Closing entry that mirrors the stated half of an outline across a line. */
  export interface IMirror {
    /** Axis that crosses the line of the mirror. */
    readonly across: "x" | "y";
    /** Where the line stands on that axis, metres; zero when absent. */
    readonly at?: Measure;
  }

  /** Ring of four corners, each sharp or an arc. */
  export function rectangle(input: IRectangle): Ring {
    return declareOutlineRectangle(input);
  }

  /** Ring whose corners lie on the ellipse. */
  export function oval(input: IOval): Ring {
    return declareOutlineOval(input);
  }

  /** Ring of equal flats around the circle of `across`, with one flat toward `-Y`. */
  export function polygon(input: IPolygon): Ring {
    return declareOutlinePolygon(input);
  }

  /** Ring whose sides touch the circle, so the whole circle stays free. */
  export function bore(input: IBore): Ring {
    return declareOutlineBore(input);
  }

  /** Ring entry along part of an ellipse, closed by the shape that carries the ring. */
  export function arc(input: IArc): Ring {
    return declareOutlineArc(input);
  }

  /** Closing entry that mirrors the stated outline half across a line. */
  export function mirror(input: IMirror): Ring {
    return declareOutlineMirror(input);
  }
}
