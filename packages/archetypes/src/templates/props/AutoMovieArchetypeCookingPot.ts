import { COOKING_POT_SIZES } from "../../internal/templates/cookingpot/COOKING_POT_SIZES";
import { COOKING_POT_BUILDS } from "../../internal/templates/cookingpot/COOKING_POT_BUILDS";
import { COOKING_POT_COLORS } from "../../internal/templates/cookingpot/COOKING_POT_COLORS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareCookingPotPart } from "../../internal/templates/cooking-vessel/declareCookingPotPart";
import { declarePotLidPart } from "../../internal/templates/cookingpot/declarePotLidPart";
import type { AutoMovieArchetypeMatter } from "../../primitives/physics/AutoMovieArchetypeMatter";

/** Constructs a steel saucepan or stockpot, open or lidded, with its handles. */
export namespace AutoMovieArchetypeCookingPot {
  /** Pot kinds. */
  export type Kind = "saucepan" | "stockpot";

  /** Outside diameter, rim height and mass. */
  export type Dimension = "diameter" | "height" | "mass";

  /** Sites and lift control of a pot and its lid. */
  export type Affordance =
    | "grip"
    | "inside"
    | "leftGrip"
    | "rightGrip"
    | "edge"
    | "lidGrip"
    | "lid"
    | "seat";

  /** Knob measurements of a pot lid. */
  export interface IKnobBuild {
    readonly diameter: number;
    readonly height: number;
    readonly stem: number;
    readonly neck: number;
  }

  /** Lid build sizes in metres. */
  export interface ILidBuild {
    readonly plate: number;
    readonly lip: number;
    readonly slack: number;
    readonly knob: IKnobBuild;
    readonly lift: number;
  }

  /** Pot build sizes in metres. */
  export interface IBuild {
    readonly wall: number;
    readonly floor: number;
    readonly foot: number;
    readonly grip: number;
    readonly roughness: number;
    readonly handle?: number;
    readonly sides?: Readonly<{ bar: number; stand: number }>;
    readonly lid: ILidBuild;
  }

  /** Pot colours as `#rrggbb`. */
  export interface IColors {
    readonly body: string;
    readonly handle: string;
    readonly lid: string;
    readonly knob: string;
  }

  /** Default builds per kind. */
  export const BUILDS: Readonly<Record<Kind, IBuild>> = COOKING_POT_BUILDS;

  /** Default colours per kind. */
  export const COLORS: Readonly<Record<Kind, IColors>> = COOKING_POT_COLORS;

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    diameter: "m",
    height: "m",
    mass: "kg",
  };

  /** Reference masses in kilograms. */
  export const REFERENCE: Readonly<Record<Kind, Readonly<Record<"mass", number>>>> = {
    saucepan: { mass: 1.1 },
    stockpot: { mass: 2.4 },
  };

  /** Published sizes and reference masses. */
  export const SIZES: Readonly<Record<Kind, Readonly<Record<Dimension, number>>>> = COOKING_POT_SIZES;

  /** Names a caller may choose from. */
  export const CHOICES = { kind: ["saucepan", "stockpot"] as const } as const;

  /** Compatibility bands marker. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = { saucepan: {}, stockpot: {} };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Kind, sizes, lid, matter and mass of a pot. */
  export interface IPartParams {
    readonly kind?: Kind;
    readonly sizes?: "published" | "specimen";
    readonly diameter?: PartMeasure;
    readonly height?: PartMeasure;
    readonly wall?: PartMeasure;
    readonly grip?: PartMeasure;
    readonly handleLength?: PartMeasure;
    readonly handleDiameter?: PartMeasure;
    readonly lid?: boolean | IAutoMoviePart | IAutoMoviePartUse;
    readonly lift?: PartMeasure;
    readonly matter?: AutoMovieArchetypeMatter.Kind;
    readonly mass?: PartMeasure;
    readonly kg?: number;
    readonly colors?: Readonly<Partial<IColors>>;
  }

  /** Sizes, matter and mass of a lid. */
  export interface ILidPartParams {
    readonly diameter: PartMeasure;
    readonly wall?: PartMeasure;
    readonly lip?: PartMeasure;
    readonly plate?: PartMeasure;
    readonly matter?: AutoMovieArchetypeMatter.Kind;
    readonly kg?: number;
    readonly colors?: Readonly<Partial<Pick<IColors, "lid" | "knob">>>;
  }

  /** Declare a pot standing on the origin. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCookingPotPart(params);
  }

  /** Declare the lid of a pot standing on its lip. */
  export function lid(params: ILidPartParams): IAutoMoviePartAssembly {
    return declarePotLidPart(params);
  }
}
