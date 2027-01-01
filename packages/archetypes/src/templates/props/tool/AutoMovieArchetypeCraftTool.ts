import { CRAFT_TOOL_FORMS } from "../../../internal/templates/craftTool/CRAFT_TOOL_FORMS";
import { CRAFT_TOOL_COLORS } from "../../../internal/templates/craftTool/CRAFT_TOOL_COLORS";
import { CRAFT_TOOL_UNITS } from "../../../internal/templates/craftTool/CRAFT_TOOL_UNITS";
import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareCraftToolPart } from "../../../internal/templates/craftTool/declareCraftToolPart";

/** Declares a slender hand tool that works by its tip. */
export namespace AutoMovieArchetypeCraftTool {
  /** The five tools. */
  export type Kind = "paintbrush" | "baton" | "needle" | "knittingNeedle" | "loopTool";

  /** Every kind. */
  export const KINDS: readonly Kind[] = ["paintbrush", "baton", "needle", "knittingNeedle", "loopTool"];

  /** The parts a craft tool has. */
  export type IForm = IPointedForm | IHeadedForm;

  /** A tool whose shaft narrows to a point. */
  export interface IPointedForm extends IShaftForm {
    end: "point";
    stitch: boolean;
    density?: never;
  }

  /** A tool with something else at its end. */
  export interface IHeadedForm extends IShaftForm {
    end: "hairs" | "loop";
    stitch?: never;
    density?: number;
  }

  /** A knob round the butt. */
  export interface IKnob {
    material: "wood" | "cork";
    held: boolean;
    ends?: number;
  }

  /** The parts of each kind. */
  export const FORMS: Readonly<Record<Kind, IForm>> = CRAFT_TOOL_FORMS;

  /** The affordance ids. */
  export type Affordance = "grip" | "tip" | "stitch" | "eye";

  /** The author's sizes. */
  export type Dimension =
    | "length" | "radius" | "grip" | "mass" | "tipLength" | "tipRadius" | "ferrule" | "knob"
    | "knobLength" | "eye" | "stitch" | "loop" | "wire" | "belly" | "bellyHeight" | "flat"
    | "eyeWidth" | "knobChamfer";

  /** The parts that have a color of their own. */
  export type Colored = "shaft" | "loop" | "ferrule" | "hairs" | "knob" | "cork";

  /** What every craft tool has. */
  interface IShaftForm {
    name: string;
    material: "steel" | "wood";
    butt: "plain" | "eye" | IKnob;
  }

  /** The authored colors by shaft material. */
  export const COLORS: Readonly<Record<IForm["material"], Readonly<Record<Colored, string>>>> = CRAFT_TOOL_COLORS;

  /** Units of each drawn dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = CRAFT_TOOL_UNITS;

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Kind, sizes, handle and mass of a craft tool. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly form?: IForm;
    readonly give?: PartMeasure;
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a craft tool along `+Z` from its butt to its tip.
   *
   * @param params What differs from the kind's estimated tool.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCraftToolPart(params);
  }
}
