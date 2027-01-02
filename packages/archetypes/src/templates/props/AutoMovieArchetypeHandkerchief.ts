import { HANDKERCHIEF_REFERENCE } from "../../internal/templates/handkerchief/HANDKERCHIEF_REFERENCE";
import { HANDKERCHIEF_COLOR } from "../../internal/templates/handkerchief/HANDKERCHIEF_COLOR";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareHandkerchiefPart } from "../../internal/templates/handkerchief/declareHandkerchiefPart";

/** Declares a square handkerchief folded in eighths or a loose limp square. */
export namespace AutoMovieArchetypeHandkerchief {
  /** The public places of the cloth. */
  export type Affordance =
    | "centerDab"
    | "grip"
    | "middlePinch"
    | "cornerPinch"
    | "pocketFold"
    | "quarterFold"
    | "quarterFoldOver"
    | "halfFold"
    | "lengthFold1"
    | "lengthFold2"
    | "lengthFold3"
    | "lengthFold4";

  /** Measurements of the model. */
  export type Dimension = "width" | "length" | "thickness" | "arealMass";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", length: "m", thickness: "m", arealMass: "kg/m2",
  };

  /** No dimension has a measured range. */
  export const BANDS: Readonly<Record<never, IAutoMovieModelBand>> = {};

  /** The authored default colour of the cloth. */
  export const COLOR: string = HANDKERCHIEF_COLOR;

  /** The cloth measurements. */
  export interface ICloth {
    sideLength: number;
    thickness: number;
    arealMass: number;
  }

  /** One cotton square for display and callers without a measured one. */
  export const REFERENCE: Readonly<ICloth> = HANDKERCHIEF_REFERENCE;

  /** Compatibility create-style parameter type. */
  export interface IParams extends ICloth {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    color?: string;
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a handkerchief is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<keyof ICloth, PartMeasure>>> {
    readonly color?: string;
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /**
   * Declare a square handkerchief folded in eighths, or one flat limp square when
   * `sheet` is supplied.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHandkerchiefPart(params);
  }
}
