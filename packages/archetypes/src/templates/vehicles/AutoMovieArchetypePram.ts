import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IPramBrake } from "../../internal/templates/pram/IPramBrake";
import type { IPramBuild } from "../../internal/templates/pram/IPramBuild";
import type { IPramHood } from "../../internal/templates/pram/IPramHood";
import type { IPramPartInput } from "../../internal/templates/pram/IPramPartInput";
import type { IPramWheel } from "../../internal/templates/pram/IPramWheel";
import { PRAM_BANDS } from "../../internal/templates/pram/PRAM_BANDS";
import { PRAM_BUILD } from "../../internal/templates/pram/PRAM_BUILD";
import { PRAM_COLORS } from "../../internal/templates/pram/PRAM_COLORS";
import { PRAM_REFERENCE } from "../../internal/templates/pram/PRAM_REFERENCE";
import { PRAM_UNITS } from "../../internal/templates/pram/PRAM_UNITS";
import { PRAM_WHEEL } from "../../internal/templates/pram/PRAM_WHEEL";
import type { PramAffordance } from "../../internal/templates/pram/PramAffordance";
import type { PramColored } from "../../internal/templates/pram/PramColored";
import type { PramDimension } from "../../internal/templates/pram/PramDimension";
import type { PramDrawnDimension } from "../../internal/templates/pram/PramDrawnDimension";
import type { PramSize } from "../../internal/templates/pram/PramSize";
import { declarePramPart } from "../../internal/templates/pram/declarePramPart";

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
