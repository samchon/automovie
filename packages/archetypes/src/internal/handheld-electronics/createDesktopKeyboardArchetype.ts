import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { DESKTOP_KEYBOARD_BUILD } from "./DESKTOP_KEYBOARD_BUILD";
import { KEYBOARD_HARDWARE_COLOR } from "./KEYBOARD_HARDWARE_COLOR";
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
    { name: "keyboard", board: KEYBOARD_HARDWARE_COLOR, keys: "#f1f2f4" },
    { ...DESKTOP_KEYBOARD_BUILD, ...params.build },
  );
}
