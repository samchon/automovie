import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareGrassPart } from "../../internal/templates/grass/declareGrassPart";

/** Constructs a bunchgrass clump whose blades and culms lean in the wind. */
export namespace AutoMovieArchetypeGrass {
  /** The hinge at the foot of each leaf blade and each culm. */
  export type Affordance = `blade${number}` | `culm${number}`;

  /** The grass clump dimensions. */
  export type Dimension = "height" | "width" | "blade" | "bladeWidth" | "mass";

  /** Where the sizes come from. */
  export type Source = "published" | "specimen";

  /** A bunchgrass clump's counts, shares and thicknesses. */
  export interface IForm {
    blades: number;
    bladeLean: IAutoMovieModelDeclaration.IExpression<never>;
    bladeThickness: number;
    culms: number;
    culmBearing: number;
    culmRadius: number;
    crown: number;
    raceme: number;
    racemeRadius: number;
  }

  /** Little bluestem's form. */
  export const FORM: Readonly<IForm> = {
    blades: 8, bladeLean: 15, bladeThickness: 0.001, culms: 5, culmBearing: 0,
    culmRadius: 0.0015, crown: 0.25, raceme: 0.15, racemeRadius: 0.003,
  };

  /** The parts that have a color of their own. */
  export type Colored = "blade" | "culm" | "raceme";

  /** Little bluestem's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    blade: "#8a9a5b", culm: "#9a8f6a", raceme: "#b7a77a",
  };

  /** Source location, model id, source, form and any fixed dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    source?: Source;
    form?: Partial<IForm>;
    colors?: Readonly<Partial<Record<Colored, string>>>;
    id?: string;
  }

  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m", width: "m", blade: "m", bladeWidth: "m", mass: "kg",
  };

  /** Little bluestem's bands. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> = {
    height: { minimum: 0.4, maximum: 1.2, unit: "m", source: { type: "estimate", reason: "Little bluestem clump height." } },
    width: { minimum: 0.25, maximum: 0.6, unit: "m", source: { type: "estimate", reason: "Little bluestem clump width." } },
    blade: { minimum: 0.15, maximum: 0.35, unit: "m", source: { type: "estimate", reason: "Little bluestem leaf length." } },
    bladeWidth: { minimum: 0.005, maximum: 0.015, unit: "m", source: { type: "estimate", reason: "Little bluestem leaf width." } },
    mass: { minimum: 0.005, maximum: 0.04, unit: "kg", source: { type: "estimate", reason: "Little bluestem shoot mass." } },
  };

  /** Parameters for the pure declarative grass clump part template. */
  export interface IPartParams {
    readonly height?: PartMeasure;
    readonly width?: PartMeasure;
    readonly blade?: PartMeasure;
    readonly bladeWidth?: PartMeasure;
    readonly form?: Readonly<Partial<IForm>>;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Declare a clump of grass as one part that stands on its `base`.
   *
   * @param params The sizes, the form and the mass.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareGrassPart(params, { mass: 0.02 }, FORM, COLORS, UNITS);
  }
}
