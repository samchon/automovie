import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSurfaceEnds,
  IAutoMoviePartLeaf,
  IAutoMovieVector3,
} from "@automovie/interface";

import { declareBarBetween } from "../../internal/primitives/bar/declareBarBetween";
import { declareBarBent } from "../../internal/primitives/bar/declareBarBent";
import { declareBarSpanBetweenSurfaces } from "../../internal/primitives/bar/declareBarSpanBetweenSurfaces";
import { declareBarStraight } from "../../internal/primitives/bar/declareBarStraight";
import type { IAutoMovieArchetypeSolid } from "./IAutoMovieArchetypeSolid";

/** Bars in the local frame of a part. */
export namespace AutoMovieArchetypeBar {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;
  type Point =
    | readonly [Measure, Measure, Measure]
    | IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;
  type End =
    | Point
    | IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;

  /** A held stretch of a bar in metres. `at` is the height of its middle along the bar. */
  export interface IGrip {
    readonly at: Measure;
    readonly length: Measure;
  }

  /** A radius at each end in metres. */
  export interface IRadii {
    readonly from: Measure;
    readonly to: Measure;
  }

  /** Inputs of one straight bar along the part's `+Y` from its origin. */
  export interface IStraightInput extends IAutoMovieArchetypeSolid {
    readonly length: Measure;
    readonly radius: Measure;
    readonly bore?: Measure;
    readonly grips?: Readonly<Record<string, IGrip>>;
    /** End that carries the mount. `"bottom"` when absent. */
    readonly by?: "bottom" | "top";
  }

  /** Common ends of one bar between two points or local anchors. */
  export interface IBetweenBase extends IAutoMovieArchetypeSolid {
    readonly from: End;
    readonly to: End;
  }

  /** A solid bar of one radius, with flat or hemispherical ends. */
  export interface IBetweenSolid extends IBetweenBase {
    readonly radius: Measure;
    readonly rim?: "from" | "to" | "both";
    readonly round?: boolean;
    readonly bore?: never;
  }

  /** A straight walled bar, with one radius or a radius at each end. */
  export interface IBetweenWall extends IBetweenBase {
    readonly radius: Measure | IRadii;
    readonly bore?: Measure | IRadii;
    readonly rim?: never;
    readonly round?: never;
  }

  /** Inputs of one straight bar between two local points or anchors. */
  export type IBetweenInput = IBetweenSolid | IBetweenWall;

  /** A solid bar between two named sibling surfaces. */
  export interface ISpanBetweenSurfacesSolid extends IBetweenSolid {
    /** Relative sibling paths of the solids whose surfaces end the span. */
    readonly surfaceEnds: IAutoMovieModelSurfaceEnds;
  }

  /** A walled bar between two named sibling surfaces. */
  export interface ISpanBetweenSurfacesWall extends IBetweenWall {
    /** Relative sibling paths of the solids whose surfaces end the span. */
    readonly surfaceEnds: IAutoMovieModelSurfaceEnds;
  }

  /** Inputs of one bar ending on named sibling surfaces. */
  export type ISpanBetweenSurfaces =
    | ISpanBetweenSurfacesSolid
    | ISpanBetweenSurfacesWall;

  /** Flat rectangular section of a bent bar in metres and the direction its width lies along. */
  export interface ISection {
    readonly width: Measure;
    readonly thickness: Measure;
    readonly across: Point;
  }

  /** Common points of one bent bar in its own frame. */
  export interface IBentBase extends IAutoMovieArchetypeSolid {
    readonly points: readonly Point[];
    /** Positive centreline fillet radius at the corners, metres. */
    readonly bendRadius?: Measure;
  }

  /** A round bent bar, optionally bored along its length. */
  export interface IBentRound extends IBentBase {
    readonly radius: Measure;
    readonly bore?: Measure;
    readonly section?: never;
  }

  /** A flat bent bar with a rectangular section. */
  export interface IBentFlat extends IBentBase {
    readonly section: ISection;
    readonly radius?: never;
    readonly bore?: never;
  }

  /** Inputs of one bar bent through a sequence of local points. */
  export type IBentInput = IBentRound | IBentFlat;

  /** Declare a round bar along `+Y` with end, middle and grip frames. */
  export function straight(input: IStraightInput): IAutoMoviePartLeaf {
    return declareBarStraight(input);
  }

  /** Declare a straight round bar between two local points or anchors with aligned end ports. */
  export function between(input: IBetweenInput): IAutoMoviePartLeaf {
    return declareBarBetween(input);
  }

  /** Declare a bar bent through local points, round or of flat rectangular section. */
  export function bent(input: IBentInput): IAutoMoviePartLeaf {
    return declareBarBent(input);
  }

  /** Declare a straight bar whose two ends terminate on named sibling surfaces. */
  export function spanBetweenSurfaces(
    input: ISpanBetweenSurfaces,
  ): IAutoMoviePartLeaf {
    return declareBarSpanBetweenSurfaces(input);
  }
}
