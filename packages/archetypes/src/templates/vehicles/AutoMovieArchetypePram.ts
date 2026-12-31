import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import {
  PRAM_BANDS,
  PRAM_BUILD,
  PRAM_COLORS,
  PRAM_REFERENCE,
  PRAM_UNITS,
  PRAM_WHEEL,
  declarePramPart,
  type IPramBrake,
  type IPramBuild,
  type IPramHood,
  type IPramPartInput,
  type IPramWheel,
  type PramAffordance,
  type PramColored,
  type PramDimension,
  type PramDrawnDimension,
  type PramSize,
} from "../../internal/templates/pram/declarePramPart";

/** A pram on four spoked wheels with a bassinet, push bar and optional swivel casters, hood or brake. */
export namespace AutoMovieArchetypePram {
  export type Affordance = PramAffordance;
  export type DrawnDimension = PramDrawnDimension;
  export type Size = PramSize;
  export type Dimension = PramDimension;
  export type Colored = PramColored;
  export type IWheel = IPramWheel;
  export type IBuild = IPramBuild;
  export type IHood = IPramHood;
  export type IBrake = IPramBrake;
  export type IPartParams = IPramPartInput;

  /** The wheels' radii, metres: the Bugaboo Fox 5's 8.5 in front and 12 in rear wheels. */
  export const WHEEL: Readonly<IWheel> = PRAM_WHEEL;
  /** The build of a pram whose author states none. */
  export const BUILD: Readonly<IBuild> = PRAM_BUILD;
  /** The authored colors of a pram whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = PRAM_COLORS;
  /** Each dimension's unit, which its band or limit shares. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = PRAM_UNITS;
  /** The Bugaboo Fox 5 bands. */
  export const BANDS: Readonly<Record<DrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>> = PRAM_BANDS;
  /** Reference bassinet and push-bar measurements in metres. */
  export const REFERENCE = PRAM_REFERENCE;

  /** Declare the pram part with its sites, controls, rolling bands, swivel casters and optional hood or brake. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePramPart(params);
  }
}
