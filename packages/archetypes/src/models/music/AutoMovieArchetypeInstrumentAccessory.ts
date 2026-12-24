import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
} from "@automovie/interface";

import { INSTRUMENT_ACCESSORY_REFERENCE } from "../../internal/instrument-accessory/INSTRUMENT_ACCESSORY_REFERENCE";
import { INSTRUMENT_ACCESSORY_UNITS } from "../../internal/instrument-accessory/INSTRUMENT_ACCESSORY_UNITS";
import { createInstrumentAccessoryArchetype } from "../../internal/instrument-accessory/createInstrumentAccessoryArchetype";

/** Declares what a player wears or holds beside an instrument. */
export namespace AutoMovieArchetypeInstrumentAccessory {
  /**
   * Declare one accessory chosen by `kind`.
   *
   * Both straps stand in the shape they take when worn and loaded: a guitar strap
   * arches over a shoulder in the XY plane with its ends level at the origin's
   * height, and a saxophone strap hangs in the XY plane from the nape at the
   * origin. With its `matter` a guitar strap is limp between its ends, and a
   * saxophone strap on both sides of its adjuster. A plectrum lies flat on the floor with its tip toward `+Z`.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's measurements, metres and kilograms.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeInstrumentAccessory.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeInstrumentAccessory.Affordance,
    AutoMovieArchetypeInstrumentAccessory.Dimension
  > {
    return createInstrumentAccessoryArchetype(params, seed);
  }

  /** The strap of a guitar, the neck strap of a saxophone or a plectrum. */
  export type Kind = "guitarStrap" | "saxophoneStrap" | "plectrum";

  /**
   * Places:
   *
   * - `shoulder`: the underside of a guitar strap's highest place, facing `-Y`.
   * - `tailEnd`, `heelEnd`: a guitar strap's ends at `-X` and `+X`, for the
   *   guitar's `strapTail` and `strapHeel`.
   * - `neck`: the inside of a saxophone strap's loop at the nape, facing `-Y`.
   * - `hook`: the middle of a saxophone strap's hook, which takes the
   *   instrument's `neckStrapRing`.
   * - `adjuster`: the piece on a saxophone strap that its loop runs through, pinched
   *   front and back.
   * - `pick`: a plectrum's wide end, pinched between thumb and forefinger.
   * - `pickTip`: a plectrum's tip, facing `+Z`.
   */
  export type Affordance =
    | "shoulder"
    | "tailEnd"
    | "heelEnd"
    | "neck"
    | "hook"
    | "adjuster"
    | "pick"
    | "pickTip";

  /**
   * Measurements of a guitar strap: the clear `span` between its ends, the `drop`
   * from the shoulder to them, and the band's `width` and `thickness`.
   */
  export type GuitarStrapDimension =
    | "span"
    | "drop"
    | "width"
    | "thickness"
    | "mass";

  /**
   * Measurements of a saxophone strap: the loop's `neckWidth` and `neckDrop`
   * along its cord's middle, the `lead` from there to the hook, the cord's
   * diameter and the hook's radius.
   */
  export type SaxophoneStrapDimension =
    | "neckWidth"
    | "neckDrop"
    | "lead"
    | "cordDiameter"
    | "hookRadius"
    | "mass";

  /** Measurements of a plectrum. */
  export type PlectrumDimension = "length" | "width" | "thickness" | "mass";

  /** Every measurement of the accessories. */
  export type Dimension =
    | GuitarStrapDimension
    | SaxophoneStrapDimension
    | PlectrumDimension;

  /** Source location, optional scene ID and guitar strap measurements. */
  export interface IGuitarStrapParams extends Record<
    GuitarStrapDimension,
    number
  > {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which accessory. */
    kind: "guitarStrap";

    /** Scene object ID, defaulting to `guitarStrap`. */
    id?: string;

    /**
     * What was measured of the band's whole cross section, its `bend` over the flat
     * side; stiff when absent.
     */
    matter?: IAutoMovieModelLine.IMatter;
  }

  /** Source location, optional scene ID and saxophone strap measurements. */
  export interface ISaxophoneStrapParams extends Record<
    SaxophoneStrapDimension,
    number
  > {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which accessory. */
    kind: "saxophoneStrap";

    /** Scene object ID, defaulting to `saxophoneStrap`. */
    id?: string;

    /**
     * The gap in the hook through which a ring enters, degrees of its circle; an
     * authored 90 when absent.
     */
    hookMouth?: number;

    /** What was measured of the cord's whole cross section; stiff when absent. */
    matter?: IAutoMovieModelLine.IMatter;
  }

  /** Source location, optional scene ID and plectrum measurements. */
  export interface IPlectrumParams extends Record<PlectrumDimension, number> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which accessory. */
    kind: "plectrum";

    /** Scene object ID, defaulting to `plectrum`. */
    id?: string;

    /**
     * One edge of its outline from the tip to the butt, the other its mirror
     * image; a rounded triangle when absent.
     */
    outline?: readonly IEdgePoint[];
  }

  /** A point of a plectrum's edge. */
  export interface IEdgePoint {
    /** Distance from the middle, of the width; at most 0.5. */
    out: number;

    /** Place along the plectrum, of its length: 0.5 at the tip, -0.5 at the butt. */
    up: number;
  }

  /** Parameters of any accessory. */
  export type IParams =
    | IGuitarStrapParams
    | ISaxophoneStrapParams
    | IPlectrumParams;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    INSTRUMENT_ACCESSORY_UNITS;

  /**
   * One authored layout for each accessory. No product was measured. Pass it, or
   * your own values, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    guitarStrap: Readonly<Record<GuitarStrapDimension, number>>;
    saxophoneStrap: Readonly<Record<SaxophoneStrapDimension, number>>;
    plectrum: Readonly<Record<PlectrumDimension, number>>;
  }> = INSTRUMENT_ACCESSORY_REFERENCE;
}
