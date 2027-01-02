import { GARDEN_TOOL_REFERENCE } from "../../../internal/templates/gardenTool/GARDEN_TOOL_REFERENCE";
import { GARDEN_TOOL_COLORS } from "../../../internal/templates/gardenTool/GARDEN_TOOL_COLORS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { GARDEN_TOOLS_FORMS } from "../../../internal/templates/gardenTool/GARDEN_TOOLS_FORMS";
import { declareGardenToolPart } from "../../../internal/templates/gardenTool/declareGardenToolPart";

/**
 * Declares garden tools: a hand trowel, a pair of bypass pruning shears, and a
 * seedling in its pot, out of its pot, and the empty pot.
 */
export namespace AutoMovieArchetypeGardenTool {
  /** The garden-tool kinds. */
  export type Kind = "handTrowel" | "pruningShears" | "seedling" | "seedlingPlug" | "nurseryPot";

  /** The affordance ids. */
  export type Affordance =
    | "grip"
    | "scoopBlade"
    | "pivot"
    | "lowerGrip"
    | "upperGrip"
    | "blade"
    | "cutEdge"
    | "pot"
    | "potInside"
    | "stem"
    | "rootball"
    | "rootGrip";

  /** Measurements of the hand trowel. */
  export type HandTrowelDimension =
    | "handleLength"
    | "handleDiameter"
    | "neckLength"
    | "neckDiameter"
    | "bladeLength"
    | "bladeWidth"
    | "bladeDepth"
    | "bladeThickness"
    | "mass";

  /** Measurements of the pruning shears. */
  export type PruningShearsDimension =
    | "handleLength"
    | "gripLength"
    | "handleWidth"
    | "handleThickness"
    | "handleSpread"
    | "bladeLength"
    | "bladeWidth"
    | "bladeThickness"
    | "opening"
    | "mass";

  /** Measurements of the empty nursery pot. */
  export type NurseryPotDimension =
    | "potTopDiameter"
    | "potBottomDiameter"
    | "potHeight"
    | "potWall"
    | "mass";

  /** Measurements of the potted seedling. */
  export type SeedlingDimension =
    | NurseryPotDimension
    | "stemHeight"
    | "stemDiameter"
    | "leafLength"
    | "leafWidth";

  /** Measurements of the seedling out of its pot. */
  export type SeedlingPlugDimension =
    | "rootTopDiameter"
    | "rootBottomDiameter"
    | "rootHeight"
    | "stemHeight"
    | "stemDiameter"
    | "leafLength"
    | "leafWidth"
    | "mass";

  /** Every measurement of the garden tools and derived dimensions. */
  export type Dimension =
    | "handleSide"
    | "potFloor"
    | "potClear"
    | HandTrowelDimension
    | PruningShearsDimension
    | SeedlingDimension
    | SeedlingPlugDimension
    | NurseryPotDimension;

  /** A place along a lengthwise part and its size there. */
  export interface IStation {
    readonly along: number;
    readonly size: number;
  }

  /** A point of a trowel's cross section. */
  export interface ITroughPoint {
    readonly across: number;
    readonly up: number;
  }

  /** A point of a shears' blade or of a leaf's edge. */
  export interface IBladePoint {
    readonly along: number;
    readonly across: number;
  }

  /** One section of a shears' grip. */
  export interface IGripStation {
    readonly back: number;
    readonly size: number;
    readonly out: number;
  }

  /** Leaves at one height of a stem, evenly round it. */
  export interface IWhorl {
    readonly up: number;
    readonly size: number;
    readonly count: number;
    readonly turn: number;
  }

  /** Proportions of a hand trowel. */
  export interface IHandTrowelForm {
    readonly handle: readonly IStation[];
    readonly scoop: readonly IStation[];
    readonly trough: readonly ITroughPoint[];
    readonly steelDensity: number;
  }

  /** Proportions of pruning shears. */
  export interface IPruningShearsForm {
    readonly grip: readonly IGripStation[];
    readonly gripCut: number;
    readonly gripHold: number;
    readonly tang: number;
    readonly tangOuter: number;
    readonly tangInner: number;
    readonly edge: readonly IBladePoint[];
    readonly tip: number;
    readonly spine: readonly IBladePoint[];
    readonly hook: readonly IBladePoint[];
    readonly throat: number;
    readonly bolt: number;
    readonly boltHead: number;
    readonly steelDensity: number;
  }

  /** Proportions of a nursery pot. */
  export interface INurseryPotForm {
    readonly rim: number;
  }

  /** Proportions of a seedling out of its pot. */
  export interface ISeedlingPlugForm {
    readonly whorls: readonly IWhorl[];
    readonly leaf: readonly IBladePoint[];
    readonly leafRise: number;
    readonly leafThickness: number;
    readonly hold: number;
  }

  /** Proportions of a seedling in its pot. */
  export interface ISeedlingForm extends INurseryPotForm, ISeedlingPlugForm {
    readonly potDensity: number;
  }

  /** The proportions of each kind. */
  export interface IForms {
    readonly handTrowel: Readonly<IHandTrowelForm>;
    readonly pruningShears: Readonly<IPruningShearsForm>;
    readonly seedling: Readonly<ISeedlingForm>;
    readonly seedlingPlug: Readonly<ISeedlingPlugForm>;
    readonly nurseryPot: Readonly<INurseryPotForm>;
  }

  /** The colored parts of each kind, as `#rrggbb`. */
  export interface IColors {
    readonly handTrowel: Readonly<Record<"handle" | "neck" | "blade", string>>;
    readonly pruningShears: Readonly<Record<"grip" | "fixedBlade" | "turningBlade" | "bolt", string>>;
    readonly seedling: Readonly<Record<"pot" | "soil" | "stem" | "leaf", string>>;
    readonly seedlingPlug: Readonly<Record<"soil" | "stem" | "leaf", string>>;
    readonly nurseryPot: Readonly<Record<"pot", string>>;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    handleLength: "m",
    handleDiameter: "m",
    neckLength: "m",
    neckDiameter: "m",
    bladeLength: "m",
    bladeWidth: "m",
    bladeDepth: "m",
    bladeThickness: "m",
    gripLength: "m",
    handleWidth: "m",
    handleThickness: "m",
    handleSpread: "m",
    opening: "degrees",
    potTopDiameter: "m",
    potBottomDiameter: "m",
    potHeight: "m",
    potWall: "m",
    handleSide: "m",
    potFloor: "m",
    potClear: "m",
    rootTopDiameter: "m",
    rootBottomDiameter: "m",
    rootHeight: "m",
    stemHeight: "m",
    stemDiameter: "m",
    leafLength: "m",
    leafWidth: "m",
    mass: "kg",
  };

  /** No kind has a sourced range; the author states every value. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = {
    handTrowel: {},
    pruningShears: {},
    seedling: {},
    seedlingPlug: {},
    nurseryPot: {},
  };

  /** Authored colors of each kind. */
  export const COLORS: IColors = GARDEN_TOOL_COLORS;

  /** One layout for each kind, metres, degrees and kilograms. */
  export const REFERENCE: Readonly<{
    handTrowel: Readonly<Record<HandTrowelDimension, number>>;
    pruningShears: Readonly<Record<PruningShearsDimension, number>>;
    seedling: Readonly<Record<SeedlingDimension, number>>;
    seedlingPlug: Readonly<Record<SeedlingPlugDimension, number>>;
    nurseryPot: Readonly<Record<NurseryPotDimension, number>>;
  }> = GARDEN_TOOL_REFERENCE;

  /** Each kind's proportions; estimates that an author can state over. */
  export const FORMS: IForms = GARDEN_TOOLS_FORMS;

  /** The names a caller may choose from. */
  export const CHOICES = {
    kind: ["handTrowel", "pruningShears", "seedling", "seedlingPlug", "nurseryPot"] as Kind[],
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  interface ISharedPartParams<K extends Kind> {
    readonly kg?: number;
    readonly form?: Partial<IForms[K]>;
    readonly colors?: Partial<IColors[K]>;
  }

  /** Sizes, handle and mass of a hand trowel. */
  export interface IHandTrowelPartParams
    extends ISharedPartParams<"handTrowel">,
      Readonly<Partial<Record<Exclude<HandTrowelDimension, "mass">, PartMeasure>>> {
    readonly kind?: "handTrowel";
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
  }

  /** Sizes and mass of pruning shears. */
  export interface IPruningShearsPartParams
    extends ISharedPartParams<"pruningShears">,
      Readonly<Partial<Record<Exclude<PruningShearsDimension, "mass">, PartMeasure>>> {
    readonly kind: "pruningShears";
  }

  /** Sizes and mass of a potted seedling. */
  export interface ISeedlingPartParams
    extends ISharedPartParams<"seedling">,
      Readonly<Partial<Record<Exclude<SeedlingDimension, "mass">, PartMeasure>>> {
    readonly kind: "seedling";
  }

  /** Sizes and mass of a seedling out of its pot. */
  export interface ISeedlingPlugPartParams
    extends ISharedPartParams<"seedlingPlug">,
      Readonly<Partial<Record<Exclude<SeedlingPlugDimension, "mass">, PartMeasure>>> {
    readonly kind: "seedlingPlug";
  }

  /** Sizes and mass of an empty nursery pot. */
  export interface INurseryPotPartParams
    extends ISharedPartParams<"nurseryPot">,
      Readonly<Partial<Record<Exclude<NurseryPotDimension, "mass">, PartMeasure>>> {
    readonly kind: "nurseryPot";
  }

  /** Part parameters of any garden tool. */
  export type IPartParams =
    | IHandTrowelPartParams
    | IPruningShearsPartParams
    | ISeedlingPartParams
    | ISeedlingPlugPartParams
    | INurseryPotPartParams;

  /**
   * Declare a garden tool of a kind.
   *
   * Its port `base` is at the origin. A trowel exposes `grip` and `scoopBlade`,
   * pruning shears expose `lowerGrip`, `upperGrip`, `blade` and `cutEdge` with
   * the `pivot` hinge control, an empty pot exposes `pot` and `potInside`, a potted
   * seedling exposes `pot`, `stem` and `rootball`, and a bare plug exposes `rootGrip`,
   * `stem` and `rootball`.
   *
   * @param params What differs from the reference object of its kind.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareGardenToolPart(params);
  }
}
