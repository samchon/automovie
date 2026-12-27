import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { GARDEN_TOOLS_BANDS } from "../../../internal/garden-tools/GARDEN_TOOLS_BANDS";
import { GARDEN_TOOLS_COLORS } from "../../../internal/garden-tools/GARDEN_TOOLS_COLORS";
import { GARDEN_TOOLS_FORMS } from "../../../internal/garden-tools/GARDEN_TOOLS_FORMS";
import { GARDEN_TOOLS_REFERENCE } from "../../../internal/garden-tools/GARDEN_TOOLS_REFERENCE";
import { GARDEN_TOOLS_UNITS } from "../../../internal/garden-tools/GARDEN_TOOLS_UNITS";
import { GARDEN_TOOL_DRESS } from "../../../internal/garden-tools/GARDEN_TOOL_DRESS";
import { createGardenToolArchetype } from "../../../internal/garden-tools/createGardenToolArchetype";
import { detailGardenTool } from "../../../internal/garden-tools/detailGardenTool";
import { declareGardenToolPart } from "../../../internal/tool-parts/declareGardenToolPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Declares garden tools: a hand trowel, a pair of bypass pruning shears, and a
 * seedling in its pot, out of its pot, and the empty pot.
 */
export namespace AutoMovieArchetypeGardenTool {
  /**
   * Declare one garden tool chosen by `kind`.
   *
   * A trowel lies along `+Z` with its handle at the rear and its scoop blade
   * on the ground. Pruning shears lie flat with their pivot at the origin,
   * handles toward `-Z` and blades toward `+Z`. A `seedling` stands in its open
   * pot, its root ball filling the pot below the rim band; a `seedlingPlug` is
   * the same plant on its bare root ball, and a `nurseryPot` the pot without
   * it, so a shot that lifts a plant out takes one of each.
   *
   * @param params Source location, the required kind, optional scene ID, that
   *   kind's measurements in metres, kilograms and degrees, and what differs
   *   from its {@link FORMS} and {@link COLORS}.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeGardenTool.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGardenTool.Affordance,
    AutoMovieArchetypeGardenTool.Dimension
  > {
    return dressModel(
      createGardenToolArchetype(params, seed),
      detail,
      GARDEN_TOOL_DRESS,
      () => detailGardenTool(params),
    );
  }

  /** The garden-tool kinds. */
  export type Kind =
    | "handTrowel"
    | "pruningShears"
    | "seedling"
    | "seedlingPlug"
    | "nurseryPot";

  /**
   * Places and controls:
   *
   * - `grip`: the trowel handle, a power grip with the palm on top.
   * - `scoopBlade`: the inside of the trowel's scoop, facing `+Y`.
   * - `pivot`: the shears' hinge about `+Y`; positive opens the blades.
   * - `lowerGrip`: the shears' fixed grip on the `+X` side, facing out.
   * - `upperGrip`: the shears' turning grip on the `-X` side, facing out.
   * - `blade`: the tip of the shears' turning blade, facing `+Z`.
   * - `cutEdge`: where the shears' blades close on a stem that stands along `+Y`.
   * - `pot`: the wall of a nursery pot, a round power grip.
   * - `potInside`: the room inside an empty pot.
   * - `stem`: a seedling's stem, a round precision grip below its leaves.
   * - `rootball`: the top of the soil, facing `+Y`.
   * - `rootGrip`: the side of a bare root ball, a round power grip.
   */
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

  /**
   * Every measurement of the garden tools, and what the compiler measures: the
   * square inside a trowel handle's round, `handleSide`, the width of a pot's
   * floor inside its wall, `potFloor`, and the side of the square that lies on
   * it, `potClear`.
   */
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
    /** Share of the part's length, from its rear end. */
    along: number;

    /** Share of the part's full cross size there. */
    size: number;
  }

  /** A point of a trowel's cross section. */
  export interface ITroughPoint {
    /** Share of the blade's width to the side of its middle. */
    across: number;

    /** Share of the blade's depth above its lowest line. */
    up: number;
  }

  /** A point of a shears' blade or of a leaf's edge. */
  export interface IBladePoint {
    /** Share of the length forward of the pivot or of the leaf's foot. */
    along: number;

    /** Share of the width toward `+X`, or away from the leaf's middle. */
    across: number;
  }

  /** One section of a shears' grip. */
  export interface IGripStation {
    /** Share of the grip's length behind its front end. */
    back: number;

    /** Share of the grip's full width and thickness. */
    size: number;

    /** The section's middle beside the pivot, as a share of `handleSpread`. */
    out: number;
  }

  /** Leaves at one height of a stem, evenly round it. */
  export interface IWhorl {
    /** Share of the stem's height. */
    up: number;

    /** Share of the full leaf length and width. */
    size: number;

    /** Number of leaves. */
    count: number;

    /** Bearing of the first leaf from `+Z` toward `+X`, degrees. */
    turn: number;
  }

  /** Proportions of a hand trowel. */
  export interface IHandTrowelForm {
    /** The handle's sections from its rear end, two or more. */
    handle: readonly IStation[];

    /** The scoop's sections from the neck to the tip, two or more. */
    scoop: readonly IStation[];

    /** The scoop's cross section from `-X` to `+X`, its lowest point at `up` 0. */
    trough: readonly ITroughPoint[];

    /** Density of the steel relative to the handle. */
    steelDensity: number;
  }

  /** Proportions of pruning shears. */
  export interface IPruningShearsForm {
    /** The grips' sections from their rear end to their front, two or more. */
    grip: readonly IGripStation[];

    /** A grip's cut corners as a share of its thickness, below one half. */
    gripCut: number;

    /** The held line beside the pivot, as a share of `handleSpread`. */
    gripHold: number;

    /** Half of a tang's width as a share of the grip's. */
    tang: number;

    /** Where a tang's outer side meets the blade, as a share of its length. */
    tangOuter: number;

    /** Where a tang's inner side meets the blade, as a share of its length. */
    tangInner: number;

    /** The turning blade's cutting edge from the pivot to before its tip. */
    edge: readonly IBladePoint[];

    /** The turning blade's tip beside the pivot, as a share of its width. */
    tip: number;

    /** The turning blade's back from behind its tip to the pivot. */
    spine: readonly IBladePoint[];

    /** The fixed blade's outline from the pivot round its tip and back. */
    hook: readonly IBladePoint[];

    /** Where a stem is cut, as a share of the blades' length. */
    throat: number;

    /** Diameter of the bolt's head as a share of the blades' width. */
    bolt: number;

    /** Height of the bolt's head as a share of a blade's thickness. */
    boltHead: number;

    /** Density of the steel relative to the padded grips. */
    steelDensity: number;
  }

  /** Proportions of a nursery pot. */
  export interface INurseryPotForm {
    /** Height of the rim band's foot as a share of the pot's. */
    rim: number;
  }

  /** Proportions of a seedling out of its pot. */
  export interface ISeedlingPlugForm {
    /** The leaves from the lowest whorl to the highest; none leaves it bare. */
    whorls: readonly IWhorl[];

    /** One side of a leaf from its foot to before its tip at the full length. */
    leaf: readonly IBladePoint[];

    /** A leaf's rise for each unit it reaches out. */
    leafRise: number;

    /** A leaf's thickness as a share of its width. */
    leafThickness: number;

    /** The held length of the stem above the soil, as a share of its height. */
    hold: number;
  }

  /** Proportions of a seedling in its pot. */
  export interface ISeedlingForm extends INurseryPotForm, ISeedlingPlugForm {
    /** Density of the thin pot relative to the moist soil and the plant. */
    potDensity: number;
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
    readonly pruningShears: Readonly<
      Record<"grip" | "fixedBlade" | "turningBlade" | "bolt", string>
    >;
    readonly seedling: Readonly<
      Record<"pot" | "soil" | "stem" | "leaf", string>
    >;
    readonly seedlingPlug: Readonly<Record<"soil" | "stem" | "leaf", string>>;
    readonly nurseryPot: Readonly<Record<"pot", string>>;
  }

  /** What an author may change of one kind's look. */
  export interface ILook<K extends Kind> {
    /** What differs from this kind's {@link FORMS}. */
    form?: Partial<IForms[K]>;

    /** What differs from this kind's {@link COLORS}, as `#rrggbb`. */
    colors?: Partial<IColors[K]>;
  }

  /** Source location, optional scene ID and trowel measurements. */
  export interface IHandTrowelParams
    extends Record<HandTrowelDimension, number>, ILook<"handTrowel"> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which garden tool. */
    kind: "handTrowel";

    /** Scene object ID, defaulting to `handTrowel`. */
    id?: string;
  }

  /** Source location, optional scene ID and pruning-shears measurements. */
  export interface IPruningShearsParams
    extends Record<PruningShearsDimension, number>, ILook<"pruningShears"> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which garden tool. */
    kind: "pruningShears";

    /** Scene object ID, defaulting to `pruningShears`. */
    id?: string;
  }

  /** Source location, optional scene ID and potted-seedling measurements. */
  export interface ISeedlingParams
    extends Record<SeedlingDimension, number>, ILook<"seedling"> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which garden tool. */
    kind: "seedling";

    /** Scene object ID, defaulting to `seedling`. */
    id?: string;
  }

  /** Source location, optional scene ID and bare-seedling measurements. */
  export interface ISeedlingPlugParams
    extends Record<SeedlingPlugDimension, number>, ILook<"seedlingPlug"> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which garden tool. */
    kind: "seedlingPlug";

    /** Scene object ID, defaulting to `seedlingPlug`. */
    id?: string;
  }

  /** Source location, optional scene ID and nursery-pot measurements. */
  export interface INurseryPotParams
    extends Record<NurseryPotDimension, number>, ILook<"nurseryPot"> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which garden tool. */
    kind: "nurseryPot";

    /** Scene object ID, defaulting to `nurseryPot`. */
    id?: string;
  }

  /** Parameters of any garden tool. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (
    | IHandTrowelParams
    | IPruningShearsParams
    | ISeedlingParams
    | ISeedlingPlugParams
    | INurseryPotParams
  );

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    GARDEN_TOOLS_UNITS;

  /** No kind has a sourced range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = GARDEN_TOOLS_BANDS;

  /**
   * One layout for each kind. Its sizes are estimates that an author can state
   * over. Pass it, or your own values, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    handTrowel: Readonly<Record<HandTrowelDimension, number>>;
    pruningShears: Readonly<Record<PruningShearsDimension, number>>;
    seedling: Readonly<Record<SeedlingDimension, number>>;
    seedlingPlug: Readonly<Record<SeedlingPlugDimension, number>>;
    nurseryPot: Readonly<Record<NurseryPotDimension, number>>;
  }> = GARDEN_TOOLS_REFERENCE;

  /** Each kind's proportions, estimates that an author can state over. */
  export const FORMS: IForms = GARDEN_TOOLS_FORMS;

  /** Each kind's authored colors. */
  export const COLORS: IColors = GARDEN_TOOLS_COLORS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      handTrowel: true,
      pruningShears: true,
      seedling: true,
      seedlingPlug: true,
      nurseryPot: true,
    }),
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What the part of every kind takes. */
  interface ISharedPartParams {
    /**
     * Mass of the whole object, kilograms. When absent, one at the sizes of
     * {@link REFERENCE} has the mass there and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /** Sizes, handle and mass of a hand trowel. Absent sizes are those of {@link REFERENCE}. */
  export interface IHandTrowelPartParams
    extends
      ISharedPartParams,
      Readonly<Partial<Record<Exclude<HandTrowelDimension, "mass">, PartMeasure>>> {
    /** Selects the hand trowel, as an absent kind does. */
    readonly kind?: "handTrowel";

    /**
     * A handle in place of its own. Its port `base` meets the neck with `+Y` back to the
     * butt, and it has the site `grip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
  }

  /** Sizes and mass of pruning shears. Absent sizes are those of {@link REFERENCE}. */
  export interface IPruningShearsPartParams
    extends
      ISharedPartParams,
      Readonly<Partial<Record<Exclude<PruningShearsDimension, "mass">, PartMeasure>>> {
    /** Selects the pruning shears. */
    readonly kind: "pruningShears";
  }

  /** Sizes and mass of a potted seedling. Absent sizes are those of {@link REFERENCE}. */
  export interface ISeedlingPartParams
    extends
      ISharedPartParams,
      Readonly<Partial<Record<Exclude<SeedlingDimension, "mass">, PartMeasure>>> {
    /** Selects the seedling in its pot. */
    readonly kind: "seedling";
  }

  /** Sizes and mass of a seedling out of its pot. Absent sizes are those of {@link REFERENCE}. */
  export interface ISeedlingPlugPartParams
    extends
      ISharedPartParams,
      Readonly<Partial<Record<Exclude<SeedlingPlugDimension, "mass">, PartMeasure>>> {
    /** Selects the seedling on its bare root ball. */
    readonly kind: "seedlingPlug";
  }

  /** Sizes and mass of an empty nursery pot. Absent sizes are those of {@link REFERENCE}. */
  export interface INurseryPotPartParams
    extends
      ISharedPartParams,
      Readonly<Partial<Record<Exclude<NurseryPotDimension, "mass">, PartMeasure>>> {
    /** Selects the empty pot. */
    readonly kind: "nurseryPot";
  }

  /** Kind, sizes and mass of a garden tool. */
  export type IPartParams =
    | IHandTrowelPartParams
    | IPruningShearsPartParams
    | ISeedlingPartParams
    | ISeedlingPlugPartParams
    | INurseryPotPartParams;

  /**
   * Declare a garden tool of a kind, laid out as {@link create} lays it out.
   *
   * Its port `base` is at the origin. A trowel has the sites `grip` and `scoopBlade`;
   * pruning shears have `lowerGrip`, `upperGrip`, `blade` and `cutEdge` and the control
   * `pivot`; an empty pot has `pot` and `potInside`, a potted seedling `pot`, `stem` and
   * `rootball`, and a bare one `rootGrip`, `stem` and `rootball`. {@link Affordance}
   * describes them.
   *
   * @param params What differs from the reference object of its kind.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareGardenToolPart(params, REFERENCE, FORMS);
  }
}
