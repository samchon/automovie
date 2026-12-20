import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createDesktopKeyboardArchetype } from "../../../internal/handheld-electronics/createDesktopKeyboardArchetype";
import type { AutoMovieArchetypeKeyboard } from "./AutoMovieArchetypeKeyboard";

/** A desktop keyboard with measured layouts and interaction surfaces. */
export namespace AutoMovieArchetypeDesktopKeyboard {
  /**
   * A full-size desktop keyboard with a level key field and a marked home row.
   *
   * The base rests centered at the origin with its typing edge toward `+Z`.
   *
   * @param params The manufacturer's model and optional model identifier.
   * @param seed The seed used to select a model when omitted.
   * @returns A model declaration with the selected keyboard layout.
   */
  export function create(
    params: AutoMovieArchetypeDesktopKeyboard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDesktopKeyboard.Affordance,
    AutoMovieArchetypeDesktopKeyboard.Dimension
  > {
    return createDesktopKeyboardArchetype(params, seed);
  }

  /* The parameters and contact identifiers of {@link AutoMovieArchetypeDesktopKeyboard}. */
  /**
   * Apple's Magic Keyboards read, both 418.7 by 114.9 mm and 10.9 mm thick:
   *
   * - `numericKeypad`: the Magic Keyboard with Numeric Keypad, 0.39 kg.
   * - `touchId`: the Magic Keyboard with Touch ID and Numeric Keypad, 0.369 kg.
   */
  export type Model = "numericKeypad" | "touchId";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = AutoMovieArchetypeKeyboard.Dimension;

  /**
   * The affordance ids. The keyboard lies flat with its front edge toward `+Z`,
   * and each frame is unrotated with `+Y` up on the keys' top:
   *
   * - `keys`: five 19.05 mm rows with the supplied front and side margin.
   * - `homeRow`: the home row, the third row from the front, ten keys wide and
   *   one key deep, framed at its middle, where the fingers rest to type.
   * - Each character of the US layout (`AutoMovieArchetypeKeyboard.Key`): that
   *   key's cap, a key-pitch square at its centre, with the rows staggered as
   *   on an ANSI keyboard.
   */
  export type Affordance = "homeRow" | "keys" | AutoMovieArchetypeKeyboard.Key;

  /** The constructor input. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    /** Front and side key field inset in metres. */
    margin: number;
    /** The identifier the scene uses. */
    id?: string;

    /** The manufacturer model, selected with the seed when omitted. */
    model?: Model;
  }
}
