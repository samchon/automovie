import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { RITUAL_PROPS_BANDS } from "../../../internal/ritual-props/RITUAL_PROPS_BANDS";
import { RITUAL_PROPS_REFERENCE } from "../../../internal/ritual-props/RITUAL_PROPS_REFERENCE";
import { RITUAL_PROPS_UNITS } from "../../../internal/ritual-props/RITUAL_PROPS_UNITS";
import { createRitualPropsArchetype } from "../../../internal/ritual-props/createRitualPropsArchetype";

/**
 * Declares props of contemplative practice: a meditation cushion, a prayer
 * mat, a stick of incense and an incense burner.
 */
export namespace AutoMovieArchetypeRitualProps {
  /**
   * Declare one prop chosen by `kind`.
   *
   * The cushion, mat and burner stand on the floor at the origin with `+Z` to
   * the front. The mat's length runs along `+Z`, its near end at `-Z`. The
   * incense stick stands along `+Y` from its bare end. The fabrics are solid:
   * how a cushion gives way under a body is not declared.
   *
   * @param params Source location, the required kind, optional scene ID and
   *   that kind's measurements, metres and kilograms.
   * @param seed Compiler seed for any optional measurement.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRitualProps.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRitualProps.Affordance,
    AutoMovieArchetypeRitualProps.Dimension
  > {
    return createRitualPropsArchetype(params, seed);
  }

  /** The four props. */
  export type Kind =
    | "meditationCushion"
    | "prayerMat"
    | "incenseStick"
    | "incenseBurner";

  /**
   * Places:
   *
   * - `seatSurface`: the cushion's top, a seat whose front edge faces `+Z`.
   * - `top`: the whole of the mat's top, facing `+Y`.
   * - `kneeZone`, `palmZone`, `foreheadZone`: places on the mat, facing `+Y`,
   *   measured from its `-Z` end, each present where its distance is stated.
   * - `grip`: the stick's bare end, a round precision grip.
   * - `tip`: the glowing end of the stick, facing `+Y`.
   * - `ashSocket`: the top of the burner's ash, where a stick is planted up to
   *   the ash's depth.
   */
  export type Affordance =
    | "seatSurface"
    | "top"
    | "kneeZone"
    | "palmZone"
    | "foreheadZone"
    | "grip"
    | "tip"
    | "ashSocket";

  /** Measurements of the cushion. */
  export type MeditationCushionDimension = "diameter" | "height" | "mass";

  /**
   * Distances from the mat's near end to the middle of a place on it, and the size
   * those places share. They describe who uses the mat, not the mat, so all may
   * stay out.
   */
  export type PrayerMatZone =
    | "kneeDistance"
    | "palmDistance"
    | "foreheadDistance"
    | "zoneWidth"
    | "zoneDepth";

  /** Measurements of the mat. */
  export type PrayerMatDimension =
    | "width"
    | "length"
    | "thickness"
    | "mass"
    | PrayerMatZone;

  /** Measurements of the incense stick. */
  export type IncenseStickDimension =
    | "length"
    | "coreDiameter"
    | "coatedDiameter"
    | "bareLength"
    | "mass";

  /** Measurements of the burner. */
  export type IncenseBurnerDimension =
    | "diameter"
    | "height"
    | "wallThickness"
    | "floorThickness"
    | "ashDepth"
    | "footHeight"
    | "footDiameter"
    | "mass";

  /**
   * Every measurement of the ritual props, and what the compiler measures on a
   * cushion: its flat face's diameter, `faceDiameter`, and the side of the
   * square seat inside it, `seatSide`.
   */
  export type Dimension =
    | "faceDiameter"
    | "seatSide"
    | MeditationCushionDimension
    | PrayerMatDimension
    | IncenseStickDimension
    | IncenseBurnerDimension;

  /** Source location, optional scene ID and cushion measurements. */
  export interface IMeditationCushionParams extends Record<
    MeditationCushionDimension,
    number
  > {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "meditationCushion";

    /** Scene object ID, defaulting to `meditationCushion`. */
    id?: string;
  }

  /** Source location, optional scene ID and mat measurements. */
  export interface IPrayerMatParams
    extends
      Record<Exclude<PrayerMatDimension, PrayerMatZone>, number>,
      Partial<Record<PrayerMatZone, number>> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "prayerMat";

    /** Scene object ID, defaulting to `prayerMat`. */
    id?: string;
  }

  /** Source location, optional scene ID and stick measurements. */
  export interface IIncenseStickParams extends Record<
    IncenseStickDimension,
    number
  > {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "incenseStick";

    /** Scene object ID, defaulting to `incenseStick`. */
    id?: string;
  }

  /** Source location, optional scene ID and burner measurements. */
  export interface IIncenseBurnerParams extends Record<
    IncenseBurnerDimension,
    number
  > {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "incenseBurner";

    /** Scene object ID, defaulting to `incenseBurner`. */
    id?: string;
  }

  /** Parameters of any ritual prop. */
  export type IParams =
    | IMeditationCushionParams
    | IPrayerMatParams
    | IIncenseStickParams
    | IIncenseBurnerParams;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    RITUAL_PROPS_UNITS;

  /** No kind has a sourced range; every measurement is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = RITUAL_PROPS_BANDS;

  /**
   * One authored layout for each prop. No product was measured for any.
   * Pass it, or your own values, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    meditationCushion: Readonly<Record<MeditationCushionDimension, number>>;
    prayerMat: Readonly<Record<PrayerMatDimension, number>>;
    incenseStick: Readonly<Record<IncenseStickDimension, number>>;
    incenseBurner: Readonly<Record<IncenseBurnerDimension, number>>;
  }> = RITUAL_PROPS_REFERENCE;
}
