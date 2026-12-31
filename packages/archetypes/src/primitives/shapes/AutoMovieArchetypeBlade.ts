import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareBladeDouble } from "../../internal/primitives/blade/declareBladeDouble";
import { declareBladeSingle } from "../../internal/primitives/blade/declareBladeSingle";
import type { IAutoMovieArchetypeSolid } from "./IAutoMovieArchetypeSolid";

/** Blades in the Y, Z plane with their edges toward `+Z`. */
export namespace AutoMovieArchetypeBlade {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Common stations of a single-edged blade, metres. */
  export interface ISingleStationBase {
    readonly y: Measure;
    /** Edge coordinate along Z, metres. */
    readonly edge: Measure;
    /** Spine coordinate along Z, metres. */
    readonly spine: Measure;
    /** Greatest thickness, metres. */
    readonly thickness: Measure;
  }

  /** A sharp-edged station without a ridge. */
  export interface ISingleStation extends ISingleStationBase {
    readonly edgeThickness?: undefined;
    readonly ridge?: undefined;
    readonly spineThickness?: undefined;
  }

  /** A single edge with its stated edge thickness and no ridge. */
  export interface ISingleEdgeStation extends ISingleStationBase {
    readonly edgeThickness: Measure;
    readonly ridge?: undefined;
    readonly spineThickness?: undefined;
  }

  /** A ridged station whose edge is sharp. */
  export interface ISingleRidgeStation extends ISingleStationBase {
    readonly edgeThickness?: undefined;
    readonly ridge: Measure;
    readonly spineThickness: Measure;
  }

  /** A ridged station whose edge states its thickness. */
  export interface ISingleRidgeEdgeStation extends ISingleStationBase {
    readonly edgeThickness: Measure;
    readonly ridge: Measure;
    readonly spineThickness: Measure;
  }

  /** Any single-edged station of one blade. */
  export type ISingleStationVariant =
    | ISingleStation
    | ISingleEdgeStation
    | ISingleRidgeStation
    | ISingleRidgeEdgeStation;

  /** Stations of a single-edged blade, all of one form. */
  export type ISingleStations =
    | readonly [ISingleStation, ISingleStation, ...ISingleStation[]]
    | readonly [ISingleEdgeStation, ISingleEdgeStation, ...ISingleEdgeStation[]]
    | readonly [ISingleRidgeStation, ISingleRidgeStation, ...ISingleRidgeStation[]]
    | readonly [ISingleRidgeEdgeStation, ISingleRidgeEdgeStation, ...ISingleRidgeEdgeStation[]];

  /** Common stations of a double-edged blade, metres. */
  export interface IDoubleStationBase {
    readonly y: Measure;
    /** Edge coordinate along Z, metres. */
    readonly edge: Measure;
    /** Back edge coordinate along Z, metres. */
    readonly back: Measure;
    /** Greatest thickness, metres. */
    readonly thickness: Measure;
    /** Place along Z of the greatest thickness, metres. */
    readonly ridge?: Measure;
  }

  /** A double-edged station with sharp edges. */
  export interface IDoubleStation extends IDoubleStationBase {
    readonly edgeThickness?: undefined;
  }

  /** A double-edged station whose edges state their thickness. */
  export interface IDoubleEdgeStation extends IDoubleStationBase {
    readonly edgeThickness: Measure;
  }

  /** Any double-edged station of one blade. */
  export type IDoubleStationVariant = IDoubleStation | IDoubleEdgeStation;

  /** Stations of a double-edged blade, all with or all without edge thickness. */
  export type IDoubleStations =
    | readonly [IDoubleStation, IDoubleStation, ...IDoubleStation[]]
    | readonly [IDoubleEdgeStation, IDoubleEdgeStation, ...IDoubleEdgeStation[]];

  /**
   * A longitudinal recess along both faces, stated in shares of one station and the blade length.
   *
   * `place` is the groove centre across the width from the middle, `width` its share of the
   * local width, and `depth` the share of the local half-thickness removed at full depth. With
   * `ends`, the depth stays full up to `full` from the first station and falls linearly to zero
   * at `ends`; both are shares of the span from the first to the last station.
   */
  export interface IFuller {
    /** Groove centre across the width from the middle: 0 middle, 0.5 edge, -0.5 spine or back. */
    readonly place: Measure;
    /** Full groove width as a share of the local width. */
    readonly width: Measure;
    /** Share of the local half-thickness removed at the groove bottom. */
    readonly depth: Measure;
    /** Share of the blade length over which full depth is kept before runout; zero when absent with `ends`. */
    readonly full?: Measure;
    /** Share of the blade length where the groove runs out; absent keeps full depth to the last station. */
    readonly ends?: Measure;
  }

  /** Inputs of one single-edged blade with its shoulder at the first station. */
  export interface ISingleInput extends IAutoMovieArchetypeSolid {
    readonly stations: ISingleStations;
    /** Optional recess along both blade faces. */
    readonly fuller?: IFuller;
  }

  /** Inputs of one double-edged blade with its shoulder at the first station. */
  export interface IDoubleInput extends IAutoMovieArchetypeSolid {
    readonly stations: IDoubleStations;
    /** Optional recess along both blade faces. */
    readonly fuller?: IFuller;
  }

  /** Declare a single-edged blade whose stations all share one section form. */
  export function single(input: ISingleInput): IAutoMoviePartLeaf {
    return declareBladeSingle(input);
  }

  /** Declare a double-edged blade with optional ridge along Z. */
  export function double(input: IDoubleInput): IAutoMoviePartLeaf {
    return declareBladeDouble(input);
  }
}
