import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareGuitarStrapPart } from "../../internal/accessory-forms/declareGuitarStrapPart";
import { declarePlectrumPart } from "../../internal/accessory-forms/declarePlectrumPart";
import { declareSaxophoneStrapPart } from "../../internal/accessory-forms/declareSaxophoneStrapPart";
import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { INSTRUMENT_ACCESSORY_BUILD } from "../../internal/instrument-accessory/INSTRUMENT_ACCESSORY_BUILD";
import { INSTRUMENT_ACCESSORY_COLORS } from "../../internal/instrument-accessory/INSTRUMENT_ACCESSORY_COLORS";
import { INSTRUMENT_ACCESSORY_DRESS } from "../../internal/instrument-accessory/INSTRUMENT_ACCESSORY_DRESS";
import { INSTRUMENT_ACCESSORY_REFERENCE } from "../../internal/instrument-accessory/INSTRUMENT_ACCESSORY_REFERENCE";
import { INSTRUMENT_ACCESSORY_UNITS } from "../../internal/instrument-accessory/INSTRUMENT_ACCESSORY_UNITS";
import { createInstrumentAccessoryArchetype } from "../../internal/instrument-accessory/createInstrumentAccessoryArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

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
    if (params.kind === "guitarStrap")
      return createInstrumentAccessoryArchetype(params, seed);
    const { detail, ...stated } = params;
    const own = stated as typeof params;
    return dressModel(
      createInstrumentAccessoryArchetype(own, seed),
      detail,
      INSTRUMENT_ACCESSORY_DRESS,
    );
  }

  /**
   * An accessory as a composable part, at the sizes of {@link REFERENCE} where the author states no
   * other.
   *
   * It hangs or lies as {@link create} places it, and its places have the names of {@link Affordance}.
   * Both straps are stiff in the shape they take when worn and loaded. The reference mass holds for
   * the reference sizes, and any other accessory weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    switch (params.kind) {
      case "guitarStrap":
        return declareGuitarStrapPart(params, REFERENCE.guitarStrap);
      case "saxophoneStrap":
        return declareSaxophoneStrapPart(params, REFERENCE.saxophoneStrap);
      case "plectrum":
        return declarePlectrumPart(params, REFERENCE.plectrum);
    }
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The kind and what of it differs from its {@link REFERENCE} and its {@link BUILD}. */
  export type IPartParams<Own extends Kind = Kind> = {
    readonly [K in Own]: Readonly<
      Partial<Record<Exclude<keyof (typeof REFERENCE)[K], "mass">, PartMeasure>>
    > & {
      readonly kind: K;

      /** What it is made to. A guitar strap is one band and has no build. */
      readonly build?: K extends keyof IBuild ? Readonly<Partial<IBuild[K]>> : never;

      /** Mass of the whole, kilograms. */
      readonly kg?: number;
    };
  }[Own];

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

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored<"guitarStrap">, string>>>;
  }

  /** Source location, optional scene ID and saxophone strap measurements. */
  export interface ISaxophoneStrapParams
    extends
      Record<SaxophoneStrapDimension, number>,
      AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which accessory. */
    kind: "saxophoneStrap";

    /** Scene object ID, defaulting to `saxophoneStrap`. */
    id?: string;

    /** What was measured of the cord's whole cross section; stiff when absent. */
    matter?: IAutoMovieModelLine.IMatter;

    /** What the strap is made to, over {@link BUILD}. */
    build?: Partial<ISaxophoneStrapBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored<"saxophoneStrap">, string>>>;
  }

  /** Source location, optional scene ID and plectrum measurements. */
  export interface IPlectrumParams
    extends
      Record<PlectrumDimension, number>,
      AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which accessory. */
    kind: "plectrum";

    /** Scene object ID, defaulting to `plectrum`. */
    id?: string;

    /** What the plectrum is made to, over {@link BUILD}. */
    build?: Partial<IPlectrumBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored<"plectrum">, string>>>;
  }

  /** How the hook and the adjuster of a saxophone strap are made. */
  export interface ISaxophoneStrapBuild {
    /** The gap in the hook through which a ring enters, degrees of its circle. */
    hookMouth: number;

    /** Diameter of the hook's wire, of the cord's. */
    hookWire: number;

    /** Size of the adjuster the loop runs through, in diameters of the cord. */
    adjuster: Readonly<Record<"width" | "height" | "depth", number>>;
  }

  /** The form of a plectrum and where it is held. */
  export interface IPlectrumBuild {
    /**
     * One edge of its outline from the tip to the butt, the other its mirror
     * image.
     */
    outline: readonly IEdgePoint[];

    /** Where the fingers pinch it. */
    pick: IPick;
  }

  /** The place where a plectrum is pinched. */
  export interface IPick {
    /** Its middle along the plectrum, as {@link IEdgePoint.up}. */
    up: number;

    /** Its width, of the plectrum's. */
    wide: number;
  }

  /** The builds of the accessories that have parts of their own form. */
  export interface IBuild {
    saxophoneStrap: ISaxophoneStrapBuild;
    plectrum: IPlectrumBuild;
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

  /** The build of each accessory whose author states none; all of it is an estimate. */
  export const BUILD: Readonly<IBuild> = INSTRUMENT_ACCESSORY_BUILD;

  /**
   * What of an accessory has a color of its own: the `band` of a guitar strap; the
   * `cord`, the `adjuster` and the `hook` of a saxophone strap; the `plate` of a
   * plectrum.
   */
  export type Colored<K extends Kind = Kind> = {
    guitarStrap: "band";
    saxophoneStrap: "cord" | "adjuster" | "hook";
    plectrum: "plate";
  }[K];

  /** The color of each where the author states none. */
  export const COLORS: {
    readonly [K in Kind]: Readonly<Record<Colored<K>, string>>;
  } = INSTRUMENT_ACCESSORY_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    INSTRUMENT_ACCESSORY_UNITS;

  /**
   * One layout of each accessory. Its sizes are estimates. Pass it, or your own
   * values, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    guitarStrap: Readonly<Record<GuitarStrapDimension, number>>;
    saxophoneStrap: Readonly<Record<SaxophoneStrapDimension, number>>;
    plectrum: Readonly<Record<PlectrumDimension, number>>;
  }> = INSTRUMENT_ACCESSORY_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      guitarStrap: true,
      saxophoneStrap: true,
      plectrum: true,
    }),
  } as const;
}
