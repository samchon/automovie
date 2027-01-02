import { TABLE_KNIFE_MODELS } from "../../../internal/templates/tableKnife/TABLE_KNIFE_MODELS";
import { TABLE_KNIFE_REFERENCE } from "../../../internal/templates/tableKnife/TABLE_KNIFE_REFERENCE";
import { TABLE_KNIFE_COLORS } from "../../../internal/templates/tableKnife/TABLE_KNIFE_COLORS";
import { TABLE_KNIFE_UNITS } from "../../../internal/templates/tableKnife/TABLE_KNIFE_UNITS";
import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareTableKnifePart } from "../../../internal/templates/tableKnife/declareTableKnifePart";

/** Constructs a table knife proxy with a precision grip and a food-side edge contact. */
export namespace AutoMovieArchetypeTableKnife {
  /** The precision handle `grip`, the middle `face` of the positive-Z edge and its `tip`. */
  export type Affordance = "face" | "grip" | "tip";

  /** The knife's dimensions. */
  export type Dimension = "blade" | "bladeWidth" | "bladeThickness" | "gripDiameter" | "gripLength" | "length" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = TABLE_KNIFE_UNITS;

  /** The read table knives. */
  export type Model = "eichenlaub" | "robertWelch";

  /** The figures of each read table knife. */
  export const MODELS: Readonly<Record<Model, Readonly<Record<"length" | "blade" | "bladeWidth" | "mass", number>>>> = TABLE_KNIFE_MODELS;

  /** The names a caller may choose from. */
  export const CHOICES = { model: ["eichenlaub", "robertWelch"] as const } as const;

  /** The parts that have a color of their own. */
  export type Colored = "blade" | "handle";

  /** The authored colors of a table knife. */
  export const COLORS: Readonly<Record<Colored, string>> = TABLE_KNIFE_COLORS;

  /** Reference handle grip diameter. */
  export const REFERENCE: Readonly<Record<"gripDiameter", number>> = TABLE_KNIFE_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, sizes, handle and mass of a table knife. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly model?: Model;
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a table knife standing on its butt with its edge toward `+Z`.
   *
   * @param params What differs from the recorded knife.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTableKnifePart(params);
  }
}
