import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { GARDEN_TOOLS_BANDS } from "../../../internal/garden-tools/GARDEN_TOOLS_BANDS";
import { GARDEN_TOOLS_REFERENCE } from "../../../internal/garden-tools/GARDEN_TOOLS_REFERENCE";
import { GARDEN_TOOLS_UNITS } from "../../../internal/garden-tools/GARDEN_TOOLS_UNITS";
import { createGardenToolArchetype } from "../../../internal/garden-tools/createGardenToolArchetype";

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
   * @param params Source location, the required kind, optional scene ID and
   *   that kind's measurements, metres, kilograms and degrees.
   * @param seed Compiler seed for any optional measurement.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeGardenTool.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGardenTool.Affordance,
    AutoMovieArchetypeGardenTool.Dimension
  > {
    return createGardenToolArchetype(params, seed);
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
   * - `lowerHandle`: the shears' fixed grip on the `+X` side, facing out.
   * - `upperHandle`: the shears' turning grip on the `-X` side, facing out.
   * - `blade`: the tip of the shears' turning blade, facing `+Z`.
   * - `cut`: where the shears' blades close on a stem that stands along `+Y`.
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
    | "lowerHandle"
    | "upperHandle"
    | "blade"
    | "cut"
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

  /** Source location, optional scene ID and trowel measurements. */
  export interface IHandTrowelParams
    extends Record<HandTrowelDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which garden tool. */
    kind: "handTrowel";

    /** Scene object ID, defaulting to `handTrowel`. */
    id?: string;
  }

  /** Source location, optional scene ID and pruning-shears measurements. */
  export interface IPruningShearsParams
    extends Record<PruningShearsDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which garden tool. */
    kind: "pruningShears";

    /** Scene object ID, defaulting to `pruningShears`. */
    id?: string;
  }

  /** Source location, optional scene ID and potted-seedling measurements. */
  export interface ISeedlingParams extends Record<SeedlingDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which garden tool. */
    kind: "seedling";

    /** Scene object ID, defaulting to `seedling`. */
    id?: string;
  }

  /** Source location, optional scene ID and bare-seedling measurements. */
  export interface ISeedlingPlugParams
    extends Record<SeedlingPlugDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which garden tool. */
    kind: "seedlingPlug";

    /** Scene object ID, defaulting to `seedlingPlug`. */
    id?: string;
  }

  /** Source location, optional scene ID and nursery-pot measurements. */
  export interface INurseryPotParams
    extends Record<NurseryPotDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which garden tool. */
    kind: "nurseryPot";

    /** Scene object ID, defaulting to `nurseryPot`. */
    id?: string;
  }

  /** Parameters of any garden tool. */
  export type IParams =
    | IHandTrowelParams
    | IPruningShearsParams
    | ISeedlingParams
    | ISeedlingPlugParams
    | INurseryPotParams;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    GARDEN_TOOLS_UNITS;

  /** No kind has a sourced range; every measurement is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = GARDEN_TOOLS_BANDS;

  /**
   * One authored layout for each kind. No product was measured for any.
   * Pass it, or your own values, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    handTrowel: Readonly<Record<HandTrowelDimension, number>>;
    pruningShears: Readonly<Record<PruningShearsDimension, number>>;
    seedling: Readonly<Record<SeedlingDimension, number>>;
    seedlingPlug: Readonly<Record<SeedlingPlugDimension, number>>;
    nurseryPot: Readonly<Record<NurseryPotDimension, number>>;
  }> = GARDEN_TOOLS_REFERENCE;
}
