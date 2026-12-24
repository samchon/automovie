import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { DESKTOP_KEYBOARD_BUILD } from "./DESKTOP_KEYBOARD_BUILD";
import { DESKTOP_KEYBOARD_COLORS } from "./DESKTOP_KEYBOARD_COLORS";
import { declareKeyboard } from "./declareKeyboard";
import { drawKeyboardHardware } from "./drawKeyboardHardware";

/** A desktop keyboard with a level key block whose caps press. */
export function createDesktopKeyboardArchetype(
  params: AutoMovieArchetypeDesktopKeyboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDesktopKeyboard.Affordance,
  AutoMovieArchetypeDesktopKeyboard.Dimension
> {
  return declareKeyboard(
    {
      type: "model",
      id: params.id ?? "keyboard",
      location: params.location,
      draw: drawKeyboardHardware("keyboard", params, seed),
    },
    { name: "keyboard", ...DESKTOP_KEYBOARD_COLORS, ...params.colors },
    { ...DESKTOP_KEYBOARD_BUILD, ...params.build },
  );
}
