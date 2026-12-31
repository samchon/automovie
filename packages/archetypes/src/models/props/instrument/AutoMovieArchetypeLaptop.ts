import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareLaptopPart } from "../../../internal/device-forms/declareLaptopPart";
import { KEYBOARD_HARDWARE_UNITS } from "../../../internal/handheld-electronics/KEYBOARD_HARDWARE_UNITS";
import { LAPTOP_BUILD } from "../../../internal/handheld-electronics/LAPTOP_BUILD";
import { LAPTOP_COLORS } from "../../../internal/handheld-electronics/LAPTOP_COLORS";
import { LAPTOP_MODELS } from "../../../internal/handheld-electronics/LAPTOP_MODELS";
import { createLaptopArchetype } from "../../../internal/handheld-electronics/createLaptopArchetype";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeDesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";

/** A laptop from the measured Air models and their input contacts. */
export namespace AutoMovieArchetypeLaptop {
  /**
   * Build a laptop with keys that press and a moving display.
   *
   * The base is centred with its typing edge toward +Z. The display lies shut on
   * the deck, and the hinge turns it up about the rear edge. The screen and lid
   * grasp follow it. How far a laptop stands open is the state of its hinge in
   * the scene, such as `travels: { hinge: 110 }`.
   *
   * @param params A manufacturer's model or the author's own sizes, the lid, the
   *   margin, the build and an optional model identifier.
   * @param seed The seed used to select a model when omitted.
   * @returns A model declaration with the selected keyboard layout.
   */
  export function create(
    params: AutoMovieArchetypeLaptop.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLaptop.Affordance,
    AutoMovieArchetypeLaptop.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createLaptopArchetype(own, seed),
      detail,
      PROP_DETAILS.keyboard,
    );
  }

  /**
   * A shut laptop as a composable part, at the sizes and the mass of a catalogue model where
   * the author states no other.
   *
   * `hinge` lifts the display with its grips, and every key and the power key go down by
   * themselves, by the names of {@link Affordance}. A laptop of the author's own sizes weighs
   * by its matter unless `kg` states its mass.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLaptopPart(params, MODELS, REFERENCE, { ...BUILD, ...params.build });
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from a catalogue model, from {@link REFERENCE} and from {@link BUILD}. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          | "width"
          | "depth"
          | "closedHeight"
          | "lidThickness"
          | "lidMass"
          | "opening"
          | "margin",
          PartMeasure
        >
      >
    > {
    /** The catalogue model; `air13` when absent. */
    readonly model?: Model;

    /** The strip in front of the keys with its trackpad; absent, there is none. */
    readonly palmRest?: Readonly<Record<keyof IPalmRest, PartMeasure>>;
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole laptop, kilograms. */
    readonly kg?: number;
  }

  /**
   * Apple's MacBook Air models read:
   *
   * - `air13`: the 13-inch, 30.41 by 21.5 cm and 1.24 kg.
   * - `air15`: the 15-inch, 34.04 by 23.76 cm and 1.51 kg.
   */
  export type Model = keyof typeof LAPTOP_MODELS;

  /** The model's lengths in metres and mass in kilograms. */
  export type Dimension = AutoMovieArchetypeDesktopKeyboard.Dimension;

  /**
   * The affordance ids. The deck lies flat with its typing edge toward `+Z`:
   *
   * - `keys`: five rows, each a key pitch deep, with the supplied front and side margin.
   * - `homeRow`: the home row, the third row from the front, ten keys wide and
   *   one key deep, framed like `keys`, where the fingers rest to type.
   * - Each character of the US layout (`AutoMovieArchetypeDesktopKeyboard.Key`): that
   *   key's cap, a key-pitch square at its centre, with the rows staggered as
   *   on an ANSI keyboard.
   * - Each other key of the main block, and the joint that presses each key, as on
   *   `AutoMovieArchetypeDesktopKeyboard`. A laptop has none of its other blocks.
   * - `hinge`: the display's hinge along the deck's rear top edge, its `+Y` axis
   *   along `-X`. Its turn is the angle between the display and the deck, from 0,
   *   shut, to the `opening`.
   * - `face`, `lid`: the display's sites, which ride `hinge` (see `Display`).
   * - `lidGrip`: the top centre of the lid's bezel, a precision pinch across the
   *   lid's thickness, the whole width long, that rides `hinge`.
   * - `palmRestSteady`: the left palm rest on the strip in front of the keys, a
   *   level surface steadying the palm; present only with `palmRest`.
   * - `trackpad`: the 2D touch surface centred on the strip in front of the
   *   keys; present only with `palmRest`.
   * - `powerButton`: the deck's top right button near the hinge, pressed down
   *   along `-Y`; it carries the small power key, which is flush with the deck.
   */
  export type Affordance =
    | "homeRow"
    | "keys"
    | "hinge"
    | "lidGrip"
    | "palmRestSteady"
    | "powerButton"
    | "powerButtonPush"
    | "trackpad"
    | Display
    | AutoMovieArchetypeDesktopKeyboard.Key
    | AutoMovieArchetypeDesktopKeyboard.NamedKey
    | AutoMovieArchetypeDesktopKeyboard.Press;

  /**
   * The display's affordance ids, both riding `hinge`:
   *
   * - `face`: the display at the middle of the lid's face, a surface whose `+Y`
   *   points out of the screen toward the user, as large as the build's
   *   `display`, read with its `+X` along the model's `+X`.
   * - `lid`: the display's top edge, a handle the fingers pinch in a precision
   *   grip across the lid's thickness to open or close it, the whole width long;
   *   the grasp exists at one turn only.
   */
  export type Display = "face" | "lid";

  /** A maker's laptop or one of the author's own sizes. */
  export type IParams = IPublishedParams | ISpecimenParams;

  /** A manufacturer's laptop. */
  export interface IPublishedParams extends ICommonParams {
    sizes?: "published";

    /** The manufacturer model, selected with the seed when omitted. */
    model?: Model;
  }

  /** A laptop of the author's own sizes, metres and kilograms. */
  export interface ISpecimenParams
    extends
      ICommonParams,
      Record<"width" | "depth" | "closedHeight" | "mass", number> {
    sizes: "specimen";
  }

  /** What every laptop takes. */
  export interface ICommonParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    /** Display assembly thickness in metres. */
    lidThickness: number;
    /** Display assembly mass in kilograms, included in the laptop mass. */
    lidMass: number;
    /** The angle to the deck at which the hinge stops the display, degrees. */
    opening: number;
    /** Front and side key field inset in metres. */
    margin: number;
    /** Optional model identifier used by the scene. */
    id?: string;

    /**
     * The strip in front of the keys, with its trackpad. Absent, the key field
     * keeps its place and the laptop has no palm rest or trackpad.
     */
    palmRest?: IPalmRest;

    /** How it is made; what is absent is as in {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How a laptop is made. */
  export interface IBuild {
    /** The plate under the keys, of the deck's height. */
    floor: number;

    /** A key's stroke, of the deck's height. */
    press: number;

    /** Room under a key's cap, in strokes, at least one. */
    room: number;

    /** The gap between two caps, of the key pitch. */
    gap: number;

    /** Metres between the centres of two neighbouring keys; a small laptop has them closer. */
    pitch: number;

    /** The display, of the lid's width and height. */
    display: { width: number; height: number };

    /**
     * The square power key: its side of the margin, its depth and its stroke of
     * the deck's height, and the opening round it of its own side.
     */
    power: { side: number; depth: number; travel: number; opening: number };
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = LAPTOP_BUILD;

  /**
   * The measures of the palm rest strip in front of the keys, metres. They are
   * estimates that an author can state over.
   */
  export interface IPalmRest {
    /** Depth of the free strip in front of the keys along Z. */
    depth: number;

    /** Trackpad width along X. */
    trackpadWidth: number;

    /** Trackpad depth along Z. */
    trackpadDepth: number;
  }

  /** What has a colour of its own. */
  export type Colored = "case" | "key" | "display" | "trackpad";

  /** The authored colours of a laptop whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = LAPTOP_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = KEYBOARD_HARDWARE_UNITS;

  /** Each model's sizes and mass as its maker states them, taken whole. */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = LAPTOP_MODELS;

  /** No dimension has a sampling range; every figure is a model's or the author's. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {};

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { model: kindsOf<Model>(MODELS) } as const;

  /**
   * Reference lid and margin measurements in metres, degrees and kilograms,
   * for display and for callers without a measured laptop lid.
   */
  export const REFERENCE: Readonly<
    Pick<ICommonParams, "margin" | "opening" | "lidThickness" | "lidMass">
  > = {
    margin: 0.008,
    opening: 110,
    lidThickness: 0.006,
    lidMass: 0.39,
  };
}
