import type {
  AutoMovieModelUnit,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import {
  DOUBLE_SCULL_BANDS,
  DOUBLE_SCULL_BUILD,
  DOUBLE_SCULL_COLORS,
  DOUBLE_SCULL_REFERENCE,
  DOUBLE_SCULL_UNITS,
  declareDoubleScullPart,
  type DoubleScullAffordance,
  type DoubleScullColored,
  type DoubleScullDimension,
  type DoubleScullSide,
  type DoubleScullStation,
  type IDoubleScullBuild,
  type IDoubleScullPartInput,
  type IDoubleScullPlace,
  type IDoubleScullPost,
  type IDoubleScullQuarter,
  type IDoubleScullRigger,
  type IDoubleScullSection,
} from "../../internal/templates/doubleScull/declareDoubleScullPart";

/** A rigged racing shell for two rowers with two articulated sculls each. */
export namespace AutoMovieArchetypeDoubleScull {
  export type Station = DoubleScullStation;
  export type Side = DoubleScullSide;
  export type Affordance = DoubleScullAffordance;
  export type Dimension = DoubleScullDimension;
  export type Colored = DoubleScullColored;
  export type IQuarter = IDoubleScullQuarter;
  export type IPost = IDoubleScullPost;
  export type ISection = IDoubleScullSection;
  export type IPlace = IDoubleScullPlace;
  export type IRigger = IDoubleScullRigger;
  export type IBuild = IDoubleScullBuild;
  export type IPartParams = IDoubleScullPartInput;

  /** The authored colors of a double scull whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = DOUBLE_SCULL_COLORS;
  /** The making of a double scull whose author states none. */
  export const BUILD: Readonly<IBuild> = DOUBLE_SCULL_BUILD;
  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = DOUBLE_SCULL_UNITS;
  /** The read shell's length and beam and the read scull's length and mass. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = DOUBLE_SCULL_BANDS;
  /** The estimated size of each part that neither read sheet publishes. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = DOUBLE_SCULL_REFERENCE;

  /** Declare the rigged double scull shell on its waterline with bow toward `+Z`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareDoubleScullPart(params);
  }
}
