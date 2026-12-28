import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareFlutePart } from "../../internal/wind-forms/declareFlutePart";
import { declareSaxophonePart } from "../../internal/wind-forms/declareSaxophonePart";
import { declareTrumpetPart } from "../../internal/wind-forms/declareTrumpetPart";
import type { IWindBuild } from "../../internal/wind-instrument/IWindBuild";
import { WIND_BUILD } from "../../internal/wind-instrument/WIND_BUILD";
import { WIND_COLORS } from "../../internal/wind-instrument/WIND_COLORS";
import { WIND_DRESS } from "../../internal/wind-instrument/WIND_DRESS";
import { WIND_UNITS } from "../../internal/wind-instrument/WIND_UNITS";
import { createWindInstrumentArchetype } from "../../internal/wind-instrument/createWindInstrumentArchetype";
import { drawWindInstrument } from "../../internal/wind-instrument/drawWindInstrument";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares the wind instruments a player blows and fingers. */
export namespace AutoMovieArchetypeWindInstrument {
  /**
   * Declare a flute, saxophone or trumpet resting on height zero.
   *
   * @param params Source location, optional scene ID, the kind and every
   *   dimension of that kind.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...own } = params;
    const model = createWindInstrumentArchetype(own, seed);
    return dressModel(model, detail, WIND_DRESS[own.kind], () =>
      drawWindInstrument(model, own),
    );
  }

  /**
   * A flute, saxophone or trumpet as a composable part, at the sizes of {@link REFERENCE} where the
   * author states no other.
   *
   * It rests as {@link create} rests it, and its places and its controls have the names of
   * {@link Affordance}. Each key's hinge counts degrees from its open rest to the pad that lies on
   * its tone hole, and each valve and the tuning slide count metres. The top of each
   * button of a trumpet has the name of its valve, and its `bell` too is the open end that the sound
   * leaves by. The reference mass holds for the reference sizes, and any other instrument
   * weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    switch (params.kind) {
      case "flute":
        return declareFlutePart(params, REFERENCE.flute);
      case "saxophone":
        return declareSaxophonePart(params, REFERENCE.saxophone);
      case "trumpet":
        return declareTrumpetPart(params, REFERENCE.trumpet);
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
      readonly build?: Readonly<Partial<IBuild[K]>>;

      /** Mass of the whole instrument, kilograms. */
      readonly kg?: number;
    };
  }[Own];

  /** The kind of instrument. */
  export type Kind = "flute" | "saxophone" | "trumpet";

  /**
   * - Flute: `embouchure`, `leftKeyRow` and `rightKeyRow` over the three keys of
   *   each hand as they stand open, the keys.
   * - Saxophone: `mouthpiece`, `neckStrapRing`, `leftKeys` and `rightKeys` over
   *   the three open keys of each hand, the keys, `bell`.
   * - Trumpet: `mouthpiece`, `leftGrip` round the valves, `rightGrip` over their
   *   buttons, the `valve1` to `valve3` sliders and `tuningSlide`, which draws the
   *   front bend of the lead pipe out.
   *
   * A key such as `leftKey1`, the index finger's, is the top of its pad, which
   * goes with it, and `leftKey1Hinge` is the hinge that lets it down from open to
   * closed. Each key of {@link Key} has both.
   */
  export type Affordance =
    | "embouchure"
    | "leftKeyRow"
    | "rightKeyRow"
    | "mouthpiece"
    | "neckStrapRing"
    | "leftKeys"
    | "rightKeys"
    | "bell"
    | "leftGrip"
    | "rightGrip"
    | "valve1"
    | "valve2"
    | "valve3"
    | "tuningSlide"
    | Key
    | `${Key}Hinge`;

  /**
   * The keys of a flute and a saxophone, 1 for the index finger's.
   *
   * - Both: the six under the fingers, `leftThumbKey` (a flute's B, a saxophone's
   *   octave key), `leftLittleKey1` (G♯), and `rightLittleKey1` (E♭).
   * - Flute: `rightLittleKey2` (C♯), `rightLittleKey3` (C) and the two trill keys
   *   between the right hand's.
   * - Saxophone: `leftLittleKey2` to `leftLittleKey4` (low C♯, B, B♭),
   *   `rightLittleKey2` (low C), `leftPalmKey1` to `leftPalmKey3` (D, E♭, F) and
   *   `rightSideKey1` to `rightSideKey3` (E, C, B♭), which the hands' sides press.
   */
  export type Key =
    | "leftKey1"
    | "leftKey2"
    | "leftKey3"
    | "rightKey1"
    | "rightKey2"
    | "rightKey3"
    | "rightTrillKey1"
    | "rightTrillKey2"
    | "leftThumbKey"
    | "leftPalmKey1"
    | "leftPalmKey2"
    | "leftPalmKey3"
    | "rightSideKey1"
    | "rightSideKey2"
    | "rightSideKey3"
    | "leftLittleKey1"
    | "leftLittleKey2"
    | "leftLittleKey3"
    | "leftLittleKey4"
    | "rightLittleKey1"
    | "rightLittleKey2"
    | "rightLittleKey3";

  /**
   * Sizes and travels in metres and the mass in kilograms. `keyTravel` is how
   * high an open key stands over its tone hole at the edge across from its rod.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "keyDiameter"
    | "keyTravel"
    | "bodyLength"
    | "bodyDiameter"
    | "neckDiameter"
    | "neckLength"
    | "bellDiameter"
    | "bellLength"
    | "tubeDiameter"
    | "valveDiameter"
    | "valveHeight"
    | "valveSpacing"
    | "valveTravel"
    | "mass";

  /** Source location, optional scene ID, the kind and its dimensions. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;

    /**
     * Replaces figures of {@link BUILD} for a kind, each group of them whole. Only
     * the build of the stated `kind` is read.
     */
    build?: { readonly [K in Kind]?: Partial<IBuild[K]> };

    /**
     * What differs from {@link COLORS} for a kind, as `#rrggbb`. Only the colors of
     * the stated `kind` are read.
     */
    colors?: { readonly [K in Kind]?: Readonly<Partial<IColors[K]>> };
  }

  /**
   * What each kind is built to beside its dimensions: the places of its keys, its
   * bends and fittings. Every bend of a tube is solid.
   */
  export type IBuild = IWindBuild;

  /** The build of each kind where the author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = WIND_BUILD;

  /**
   * What of a flute has a color of its own:
   *
   * - `tube`: the tube, its rings and its lip plate.
   * - `key`: the keys, their rods and their posts.
   * - `hole`: the dark of the blowing hole.
   */
  export type FluteColored = "tube" | "key" | "hole";

  /**
   * What of a saxophone has a color of its own:
   *
   * - `body`: the body, the neck and their fittings.
   * - `bell`: the bell.
   * - `key`: the keys and their rods.
   * - `mouthpiece`: the mouthpiece.
   */
  export type SaxophoneColored = "body" | "bell" | "key" | "mouthpiece";

  /**
   * What of a trumpet has a color of its own:
   *
   * - `body`: the tubes, the casings and the caps.
   * - `bell`: the bell.
   * - `mouthpiece`: the mouthpiece.
   * - `piston`: the pistons and their stems.
   * - `button`: the buttons on the stems.
   */
  export type TrumpetColored =
    | "body"
    | "bell"
    | "mouthpiece"
    | "piston"
    | "button";

  /** The colors of each kind, as `#rrggbb`. */
  export interface IColors {
    /** A flute. */
    flute: Readonly<Record<FluteColored, string>>;

    /** A saxophone. */
    saxophone: Readonly<Record<SaxophoneColored, string>>;

    /** A trumpet. */
    trumpet: Readonly<Record<TrumpetColored, string>>;
  }

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<IColors> = WIND_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WIND_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { flute: {}, saxophone: {}, trumpet: {} };

  /** One size of each kind, in metres and kilograms; an estimate. */
  export const REFERENCE = {
    flute: {
      length: 0.66,
      diameter: 0.019,
      keyDiameter: 0.017,
      keyTravel: 0.003,
      mass: 0.4,
    },
    saxophone: {
      bodyLength: 0.55,
      bodyDiameter: 0.09,
      neckDiameter: 0.025,
      neckLength: 0.15,
      bellDiameter: 0.12,
      bellLength: 0.25,
      keyDiameter: 0.03,
      keyTravel: 0.007,
      mass: 2.5,
    },
    trumpet: {
      length: 0.48,
      tubeDiameter: 0.012,
      bellDiameter: 0.123,
      bellLength: 0.2,
      valveDiameter: 0.02,
      valveHeight: 0.09,
      valveSpacing: 0.027,
      valveTravel: 0.017,
      mass: 1.1,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      flute: true,
      saxophone: true,
      trumpet: true,
    }),
  } as const;
}
