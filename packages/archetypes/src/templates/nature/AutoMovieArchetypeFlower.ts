import { FLOWER_REFERENCE } from "../../internal/templates/flower/FLOWER_REFERENCE";
import { FLOWER_FORM } from "../../internal/templates/flower/FLOWER_FORM";
import { FLOWER_COLORS } from "../../internal/templates/flower/FLOWER_COLORS";
import { FLOWER_UNITS } from "../../internal/templates/flower/FLOWER_UNITS";
import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareFlowerPart } from "../../internal/templates/flower/declareFlowerPart";

/** An oxeye daisy whose stem bends in the wind. */
export namespace AutoMovieArchetypeFlower {
  /** The stem's lean control and bend chain. */
  export type Affordance = "stem";

  /** The flower's dimensions. */
  export type Dimension = "height" | "bloom" | "leaf" | "mass" | "radius" | "tilt" | "incline" | "rise";

  /** Where height, bloom and leaf come from. */
  export type Source = "published" | "specimen";

  /** A flower's counts, shares and thicknesses. */
  export interface IForm {
    tilt: number;
    leaves: number;
    disc: number;
    discThickness: number;
    rayThickness: number;
    stemRadius: number;
    leafThickness: number;
    leafWidth: number;
    leafWidest: number;
    leafRise: number;
  }

  /** An oxeye daisy's form. */
  export const FORM: Readonly<IForm> = FLOWER_FORM;

  /** The parts that have a color of their own. */
  export type Colored = "stem" | "rays" | "disc" | "leaf";

  /** An oxeye daisy's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = FLOWER_COLORS;

  /** The live shoot's mass, and any drawn dimension to fix. */
  export interface IParams extends Partial<Record<Exclude<Dimension, "radius" | "tilt" | "incline" | "rise">, number>> {
    location?: IAutoMovieCompilerLocation;
    mass: number;
    source?: Source;
    form?: Partial<IForm>;
    colors?: Readonly<Partial<Record<Colored, string>>>;
    id?: string;
  }

  /** Unit of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = FLOWER_UNITS;

  /** The oxeye daisy's published bands. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {
    height: { minimum: 0.3048, maximum: 0.9144, unit: "m", source: { type: "web", title: "NC State Extension Plant Toolbox", address: "https://plants.ces.ncsu.edu/" } },
    bloom: { minimum: 0.0254, maximum: 0.0508, unit: "m", source: { type: "web", title: "NC State Extension Plant Toolbox", address: "https://plants.ces.ncsu.edu/" } },
    leaf: { minimum: 0.0762, maximum: 0.1524, unit: "m", source: { type: "web", title: "NC State Extension Plant Toolbox", address: "https://plants.ces.ncsu.edu/" } },
  };

  /** Reference live mass in kilograms. */
  export const REFERENCE = FLOWER_REFERENCE;

  /** Parameters for the pure declarative flower part template. */
  export interface IPartParams {
    readonly height?: PartMeasure;
    readonly bloom?: PartMeasure;
    readonly leaf?: PartMeasure;
    readonly form?: Readonly<Partial<IForm>>;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Declare a flower as one part that stands on its `base`.
   *
   * @param params The sizes, the form and the mass.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFlowerPart(params);
  }
}
