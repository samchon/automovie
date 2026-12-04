import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeDesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeLaptop } from "./AutoMovieArchetypeLaptop";
import * as KeyboardHardware from "../internal/handheld-electronics/KeyboardHardware";
import { KeyboardRecipe } from "../internal/handheld-electronics/KeyboardRecipe";

import { createKeyboardArchetype } from "../internal/seeded-parameters/createKeyboardArchetype";

/** Public operations for Auto Movie Archetype Keyboard. */
export namespace AutoMovieArchetypeKeyboard {
  /**
   * Reads a saved desktop keyboard or laptop recipe.
   *
   * @param params The saved kind, model and optional identifier.
   * @param seed The seed used by the selected producer.
   * @returns An input device with its original contact frames.
   * @throws {AutoMovieArchetypeRefusal} For an unsupported model or any
   *   dimension override.
   */
  export function create(
    params: AutoMovieArchetypeKeyboard.IParams,
    seed?: number,
  ): AutoMovieArchetype<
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
  export type Kind = KeyboardHardware.Kind;

  /**
   * The affordance ids across both kinds:
   *
   * - `keys`, `homeRow`: the key field and its home row on the deck's top, both
   *   kinds; see `AutoMovieArchetypeDesktopKeyboard.Affordance`.
   * - `screen`, `lid`: a laptop's display face and the lid's top edge; see
   *   `AutoMovieArchetypeLaptop.Display`. The laptop producer also builds the
   *   display's `hinge`.
   */
  export type Affordance = KeyboardHardware.Affordance;

  /** Outside dimensions in metres and mass in kilograms. */
  export type Dimension = KeyboardHardware.Dimension;

  /** The saved kind, manufacturer model, dimensions and optional identifier. */
  export type IParams = KeyboardHardware.IParams;

  /** The individual figures for one manufacturer model. */
  export type Figures = KeyboardHardware.Figures;

  /** The manufacturer models shared by the saved kinds. */
  export type Model = KeyboardHardware.Model;

  /** The original saved kind order. */
  export const KINDS: typeof KeyboardHardware.KINDS = KeyboardRecipe.KINDS;

  /** Distance between adjacent key centres, in metres. */
  export const PITCH: typeof KeyboardHardware.PITCH = KeyboardHardware.PITCH;

  /** Case edge to key-field margin, in metres. */
  export const MARGIN: typeof KeyboardHardware.MARGIN = KeyboardHardware.MARGIN;

  /** Inclination of the open lid, in degrees. */
  export const LID: typeof KeyboardHardware.LID = KeyboardHardware.LID;

  /** Thickness of the open lid, in metres. */
  export const LID_THICKNESS: typeof KeyboardHardware.LID_THICKNESS =
    KeyboardHardware.LID_THICKNESS;

  /** The units of recorded dimensions. */
  export const UNITS: typeof KeyboardHardware.UNITS = KeyboardHardware.UNITS;

  /** Manufacturer figures by kind and model. */
  export const MODELS: typeof KeyboardHardware.MODELS = KeyboardHardware.MODELS;

  /** The free dimension bands by kind. */
  export const BANDS: typeof KeyboardHardware.BANDS = KeyboardHardware.BANDS;

  /** Each saved selector's named producer. */
  export interface IProducers {
    /** The named producer for the saved `keyboard` selector. */
    keyboard: typeof AutoMovieArchetypeDesktopKeyboard.create;

    /** The named producer for the saved `laptop` selector. */
    laptop: typeof AutoMovieArchetypeLaptop.create;
  }

  /** The public producer for each saved kind. */
  export const PRODUCERS: Readonly<IProducers> = {
    keyboard: AutoMovieArchetypeDesktopKeyboard.create,
    laptop: AutoMovieArchetypeLaptop.create,
  };
}
