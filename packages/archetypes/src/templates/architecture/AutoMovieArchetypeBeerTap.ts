import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { BEER_TAP_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeBeerTap/BEER_TAP_CONSTANTS";
const { BEER_TAP_BANDS, BEER_TAP_COLORS, BEER_TAP_REFERENCE, BEER_TAP_UNITS } = BEER_TAP_CONSTANTS;
import { declareBeerTapPart } from "../../internal/templates/AutoMovieArchetypeBeerTap/declareBeerTapPart";

/** A beer tower on a bar with two faucets, each opened by a lever a hand pulls. */
export namespace AutoMovieArchetypeBeerTap {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Affordance = "leftMouth" | "rightMouth" | "leftTap" | "rightTap" | "leftPull" | "rightPull";
  export type Published =
    | "height" | "columnDiameter" | "baseDiameter" | "headDiameter" | "spacing"
    | "faucetLength" | "faucetOut" | "faucetDrop" | "studRise";
  export type Dimension = Published | "plate" | "bodyWidth" | "studWidth" | "headWidth" | "pull" | "mass";
  export type Colored = "tower" | "faucets";

  export const COLORS: Readonly<Record<Colored, string>> = BEER_TAP_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = BEER_TAP_UNITS;
  export const BANDS: Readonly<Record<Published, IAutoMovieModelValue>> = BEER_TAP_BANDS;
  export const REFERENCE = BEER_TAP_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly source?: "published" | "specimen";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export type IInput = IPartParams;

  /** Declare a two-faucet beer tower as a composable part. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBeerTapPart(params);
  }
}
