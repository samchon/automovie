import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareShrubPart } from "../../internal/templates/shrub/declareShrubPart";

/** Constructs a rounded shrub whose main stems bend in the wind. */
export namespace AutoMovieArchetypeShrub {
  /** Each main stem's hinge at the ground. */
  export type Affordance = `stem${number}`;

  /** The authored specimen dimensions. */
  export type AuthoredDimension = "height" | "width" | "mass";

  /** The specimen and stem slope dimensions. */
  export type Dimension = AuthoredDimension | "stemRise" | "stemRun" | "stemLength";

  /** Where the sizes come from. */
  export type Source = "published" | "specimen";

  /** A rounded shrub's stems and shares. */
  export interface IForm {
    stems: number;
    crownBase: number;
    stemFoot: number;
    stemHeart: number;
    stemRadius: number;
  }

  /** A boxwood's form. */
  export const FORM: Readonly<IForm> = {
    stems: 3, crownBase: 0.2, stemFoot: 0.3, stemHeart: 0.4, stemRadius: 0.02,
  };

  /** The parts that have a color of their own. */
  export type Colored = "crown" | "stem";

  /** A boxwood's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    crown: "#3f5f2f", stem: "#5a4530",
  };

  /** Source location, model id, source, form and any fixed dimensions. */
  export interface IParams extends Partial<Record<AuthoredDimension, number>> {
    location?: IAutoMovieCompilerLocation;
    source?: Source;
    form?: Partial<IForm>;
    colors?: Readonly<Partial<Record<Colored, string>>>;
    id?: string;
  }

  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m", width: "m", mass: "kg", stemRise: "m", stemRun: "m", stemLength: "m",
  };

  /** Common boxwood's bands. */
  export const BANDS: Readonly<Record<AuthoredDimension, IAutoMovieModelBand>> = {
    height: { minimum: 0.6, maximum: 6.096, unit: "m", source: { type: "estimate", reason: "Boxwood height." } },
    width: { minimum: 0.5, maximum: 4.572, unit: "m", source: { type: "estimate", reason: "Boxwood width." } },
    mass: { minimum: 0.5, maximum: 30, unit: "kg", source: { type: "estimate", reason: "Boxwood shoot mass." } },
  };

  /** Parameters for the pure declarative shrub part template. */
  export interface IPartParams {
    readonly height?: PartMeasure;
    readonly width?: PartMeasure;
    readonly form?: Readonly<Partial<IForm>>;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Declare a shrub as one part that stands on its `base`.
   *
   * @param params The sizes, the form and the mass.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareShrubPart(params, { mass: 1 }, FORM, COLORS, UNITS);
  }
}
