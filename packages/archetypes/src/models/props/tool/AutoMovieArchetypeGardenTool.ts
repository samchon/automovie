import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createGardenToolArchetype } from "../../../internal/garden-tools/createGardenToolArchetype";
import { GARDEN_TOOLS_BANDS } from "../../../internal/garden-tools/GARDEN_TOOLS_BANDS";
import { GARDEN_TOOLS_REFERENCE } from "../../../internal/garden-tools/GARDEN_TOOLS_REFERENCE";
import { GARDEN_TOOLS_UNITS } from "../../../internal/garden-tools/GARDEN_TOOLS_UNITS";

/**
 * Declares garden tools: a hand trowel, a pair of bypass pruning shears and a
 * potted seedling.
 */
export namespace AutoMovieArchetypeGardenTool {
  /**
   * Declare one garden tool chosen by `kind`.
   *
   * A trowel lies along `+Z` with its handle at the rear and its scoop blade
   * on the ground. Pruning shears lie flat with their pivot at the origin,
   * handles toward `-Z` and blades toward `+Z`. A seedling stands in its open
   * pot on the floor, its rootball filling the pot.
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

  /** The three garden-tool kinds. */
  export type Kind = "handTrowel" | "pruningShears" | "seedling";

  /**
   * Places and controls:
   *
   * - `grip`: the trowel handle, a power grip with the palm on top.
   * - `scoopBlade`: the inside of the trowel's scoop, facing `+Y`.
   * - `pivot`: the shears' hinge about `+Y`; positive opens the blades.
   * - `lowerHandle`: the shears' fixed handle on the `+X` side.
   * - `upperHandle`: the shears' turning handle on the `-X` side.
   * - `blade`: the tip of the shears' turning blade, facing `+Z`.
   * - `pot`: the seedling's pot, a round power grip.
   * - `stem`: the seedling's stem, a round precision grip.
   * - `rootball`: the top of the soil, facing `+Y`.
   */
  export type Affordance =
    | "grip"
    | "scoopBlade"
    | "pivot"
    | "lowerHandle"
    | "upperHandle"
    | "blade"
    | "pot"
    | "stem"
    | "rootball";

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

  /** Measurements of the seedling. */
  export type SeedlingDimension =
    | "potTopDiameter"
    | "potBottomDiameter"
    | "potHeight"
    | "potWall"
    | "stemHeight"
    | "stemDiameter"
    | "leafLength"
    | "leafWidth"
    | "mass";

  /** Every measurement of the garden tools. */
  export type Dimension =
    | HandTrowelDimension
    | PruningShearsDimension
    | SeedlingDimension;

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

  /** Source location, optional scene ID and seedling measurements. */
  export interface ISeedlingParams extends Record<SeedlingDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which garden tool. */
    kind: "seedling";

    /** Scene object ID, defaulting to `seedling`. */
    id?: string;
  }

  /** Parameters of any garden tool. */
  export type IParams =
    | IHandTrowelParams
    | IPruningShearsParams
    | ISeedlingParams;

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
  }> = GARDEN_TOOLS_REFERENCE;
}
