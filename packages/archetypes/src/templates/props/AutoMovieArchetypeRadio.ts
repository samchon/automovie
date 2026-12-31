import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { kindsOf } from "../../internal/templates/radio/authored-measures/kindsOf";
import { declareRadioPart } from "../../internal/templates/radio/device-forms/declareRadioPart";
import { HANDHELD_DEVICE_UNITS } from "../../internal/templates/radio/handheld-electronics/HANDHELD_DEVICE_UNITS";
import { RADIO_BUILD } from "../../internal/templates/radio/handheld-electronics/RADIO_BUILD";
import { RADIO_COLORS } from "../../internal/templates/radio/handheld-electronics/RADIO_COLORS";
import { RADIO_MODELS } from "../../internal/templates/radio/handheld-electronics/RADIO_MODELS";
import type { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";
import type { IDetailOptions } from "../../internal/templates/radio/IDetailOptions";

/**
 * Constructs an upright two-way radio with a front speaker grille, a talk key, an
 * antenna, two turning knobs and a full-height grasp.
 */
export namespace AutoMovieArchetypeRadio {
  

  /**
   * An upright two-way radio as a composable part, at the sizes and the mass of a catalogue
   * model where the author states no other.
   *
   * The talk key and both knobs are controls of their own, by the names of {@link Affordance},
   * and `volume` and `channel` are also the sites on the knobs' tops, which turn with them. A
   * radio of the author's own sizes weighs by its matter unless `kg` states its mass.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRadioPart(params, MODELS, { ...BUILD, ...params.build });
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from a catalogue model and from {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The catalogue model; `nimh1400` when absent. */
    readonly model?: Model;

    /** `published` selects a catalogue model; `specimen` requires every dimension and mass. */
    readonly sizes?: "published" | "specimen";

    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole radio, kilograms (alias for `kg`). */
    readonly mass?: PartMeasure;

    /** Mass of the whole radio, kilograms. */
    readonly kg?: number;
  }

  /* The parameters and affordance identifiers of {@link AutoMovieArchetypeRadio}. */
  /**
   * The Motorola CP200d's battery options, each fixing the radio's body depth
   * and whole mass:
   *
   * - `nimh1400`: the 1400 mAh NiMH battery, 42 mm deep and 406 g.
   * - `liIon1600`: the 1600 mAh Li-ion battery, 39 mm and 341 g.
   * - `liIon2250`: the 2250 mAh Li-ion battery, 44 mm and 346 g.
   * - `liIon2900`: the 2900 mAh Li-ion battery, 44 mm and 348 g.
   */
  export type Model = keyof typeof RADIO_MODELS;

  /**
   * Case width, height and battery-dependent thickness in metres, without the
   * antenna and the knobs, and mass in kilograms.
   */
  export type Dimension = "height" | "mass" | "thickness" | "width";

  /**
   * - `grip`: the full-height power grip on the back.
   * - `speaker`: the front face the grille lies in.
   * - `talk`: the talk key in the `-X` edge, pressed in along `+X`.
   * - `talkPush`: that key's face, moving with it.
   * - `volume`, `channel`: the two knobs on top, turning about `+Y`.
   */
  export type Affordance =
    | "channel"
    | "channelGrip"
    | "grip"
    | "speaker"
    | "talk"
    | "talkPush"
    | "volume"
    | "volumeGrip";

  /** A maker's radio or one of the author's own sizes. */
  export type IParams = IDetailOptions & (IPublishedParams | ISpecimenParams);

  /** Optional scene ID and one CP200d battery configuration. */
  export interface IPublishedParams extends ICommonParams {
    sizes?: "published";

    /** Selects a complete body and mass. */
    model?: Model;
  }

  /** A radio of the author's own sizes. */
  export interface ISpecimenParams
    extends ICommonParams, Record<Dimension, number> {
    sizes: "specimen";
  }

  /** What every radio takes. */
  export interface ICommonParams {
    location?: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `device`. */
    id?: string;

    /** How it is made; what is absent is as in {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How a radio is made. Heights are measured up from its bottom edge. */
  export interface IBuild {
    /** The slotted front plate, of the thickness. */
    face: number;

    /** Radius of the case's corners, of the width. */
    corner: number;

    /**
     * The speaker's slots: how many, the height of their middle, their length of
     * the width, and their step and opening of the height.
     */
    grille: {
      slots: number;
      y: number;
      width: number;
      pitch: number;
      slot: number;
    };

    /** The talk key. */
    talk: AutoMovieArchetypePhone.IEdgeKey;

    /**
     * The antenna: its `x` from the middle toward `+X` and its diameter, of the
     * width, and its length of the case's height.
     */
    antenna: { x: number; diameter: number; length: number };

    /** The volume knob. */
    volume: IKnob;

    /** The channel knob. */
    channel: IKnob;

    /**
     * The line on a knob that shows how far it is turned: its middle's `y` from
     * the knob's, its width and its length, of the knob's diameter.
     */
    pointer: { y: number; width: number; length: number };
  }

  /**
   * A knob on top: its `x` from the middle toward `+X` and its diameter, of the
   * width, its height of the case's and its whole turn in degrees.
   */
  export interface IKnob {
    x: number;
    diameter: number;
    height: number;
    travel: number;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = RADIO_BUILD;

  /** What has a colour of its own. */
  export type Colored = "case" | "face" | "key" | "antenna" | "knob" | "pointer";

  /** The authored colours of a two-way radio whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = RADIO_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = HANDHELD_DEVICE_UNITS;

  /** Each model's sizes and mass as its maker states them, taken whole. */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = RADIO_MODELS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { model: kindsOf<Model>(MODELS) } as const;
}
