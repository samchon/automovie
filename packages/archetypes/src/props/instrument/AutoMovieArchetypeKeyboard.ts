import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { IKeyboardHardwareKindModels } from "../../internal/handheld-electronics/IKeyboardHardwareKindModels";
import type { IKeyboardHardwareParams } from "../../internal/handheld-electronics/IKeyboardHardwareParams";
import { KEYBOARD_HARDWARE_BANDS } from "../../internal/handheld-electronics/KEYBOARD_HARDWARE_BANDS";
import { KEYBOARD_HARDWARE_KINDS } from "../../internal/handheld-electronics/KEYBOARD_HARDWARE_KINDS";
import { KEYBOARD_HARDWARE_LID } from "../../internal/handheld-electronics/KEYBOARD_HARDWARE_LID";
import { KEYBOARD_HARDWARE_LID_THICKNESS } from "../../internal/handheld-electronics/KEYBOARD_HARDWARE_LID_THICKNESS";
import { KEYBOARD_HARDWARE_MARGIN } from "../../internal/handheld-electronics/KEYBOARD_HARDWARE_MARGIN";
import { KEYBOARD_HARDWARE_MODELS } from "../../internal/handheld-electronics/KEYBOARD_HARDWARE_MODELS";
import { KEYBOARD_HARDWARE_PITCH } from "../../internal/handheld-electronics/KEYBOARD_HARDWARE_PITCH";
import { KEYBOARD_HARDWARE_UNITS } from "../../internal/handheld-electronics/KEYBOARD_HARDWARE_UNITS";
import type { KeyboardHardwareAffordance } from "../../internal/handheld-electronics/KeyboardHardwareAffordance";
import type { KeyboardHardwareDimension } from "../../internal/handheld-electronics/KeyboardHardwareDimension";
import type { KeyboardHardwareFigures } from "../../internal/handheld-electronics/KeyboardHardwareFigures";
import type { KeyboardHardwareKind } from "../../internal/handheld-electronics/KeyboardHardwareKind";
import type { KeyboardHardwareModel } from "../../internal/handheld-electronics/KeyboardHardwareModel";
import { createKeyboardArchetype } from "../../internal/seeded-parameters/createKeyboardArchetype";
import { AutoMovieArchetypeDesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeLaptop } from "./AutoMovieArchetypeLaptop";

/** Public operations for Auto Movie Archetype Keyboard. */
export namespace AutoMovieArchetypeKeyboard {
  /**
   * Reads a saved desktop keyboard or laptop recipe.
   *
   * @param params The saved kind, model and optional identifier.
   * @param seed The seed used by the selected producer.
   * @returns The admitted model or independent authored input findings.

   */
  export function create(
    params: AutoMovieArchetypeKeyboard.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeKeyboard.Affordance,
    AutoMovieArchetypeKeyboard.Dimension
  > {
    return createKeyboardArchetype(params, seed);
  }

  /**
   * The kinds: `keyboard`, a full-size desktop keyboard
   * (`AutoMovieArchetypeDesktopKeyboard`), and `laptop`
   * (`AutoMovieArchetypeLaptop`).
   */
  export type Kind = KeyboardHardwareKind;

  /**
   * The affordance ids across both kinds:
   *
   * - `keys`, `homeRow`: the key field and its home row on the deck's top, both
   *   kinds; see `AutoMovieArchetypeDesktopKeyboard.Affordance`.
   * - `screen`, `lid`: a laptop's display face and the lid's top edge; see
   *   `AutoMovieArchetypeLaptop.Display`. The laptop producer also builds the
   *   display's `hinge`.
   */
  export type Affordance = KeyboardHardwareAffordance;

  /** Outside dimensions in metres and mass in kilograms. */
  export type Dimension = KeyboardHardwareDimension;

  /** The saved kind, manufacturer model, dimensions and optional identifier. */
  export type IParams = IKeyboardHardwareParams;

  /** The individual figures for one manufacturer model. */
  export type Figures = KeyboardHardwareFigures;

  /** The manufacturer models shared by the saved kinds. */
  export type Model = KeyboardHardwareModel;

  /** The original saved kind order. */
  export const KINDS: readonly Kind[] = KEYBOARD_HARDWARE_KINDS;

  /** Distance between adjacent key centres, in metres. */
  export const PITCH: number = KEYBOARD_HARDWARE_PITCH;

  /** Case edge to key-field margin, in metres. */
  export const MARGIN: number = KEYBOARD_HARDWARE_MARGIN;

  /** Inclination of the open lid, in degrees. */
  export const LID: number = KEYBOARD_HARDWARE_LID;

  /** Thickness of the open lid, in metres. */
  export const LID_THICKNESS: number = KEYBOARD_HARDWARE_LID_THICKNESS;

  /** The units of recorded dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = KEYBOARD_HARDWARE_UNITS;

  /** Manufacturer figures by kind and model. */
  export const MODELS: Readonly<{
    [K in Kind]: Readonly<Record<IKeyboardHardwareKindModels[K], Figures>>;
  }> = KEYBOARD_HARDWARE_MODELS;

  /** The free dimension bands by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = KEYBOARD_HARDWARE_BANDS;

  /** Each saved selector's named producer. */
  export interface IProducers {
    /** The named producer for the saved `keyboard` selector. */
    keyboard: (
      params?: AutoMovieArchetypeDesktopKeyboard.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeDesktopKeyboard.Affordance,
      AutoMovieArchetypeDesktopKeyboard.Dimension
    >;

    /** The named producer for the saved `laptop` selector. */
    laptop: (
      params?: AutoMovieArchetypeLaptop.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeLaptop.Affordance,
      AutoMovieArchetypeLaptop.Dimension
    >;
  }

  /** The public producer for each saved kind. */
  export const PRODUCERS: Readonly<IProducers> = {
    keyboard: AutoMovieArchetypeDesktopKeyboard.create,
    laptop: AutoMovieArchetypeLaptop.create,
  };
}
