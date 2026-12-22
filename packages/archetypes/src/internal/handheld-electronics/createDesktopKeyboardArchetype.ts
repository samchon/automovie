import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { KEYBOARD_HARDWARE_COLOR } from "./KEYBOARD_HARDWARE_COLOR";
import { declareKeyboard } from "./declareKeyboard";
import { drawKeyboardHardware } from "./drawKeyboardHardware";

/** A full-size desktop keyboard with a level key field and a marked home row. */
export function createDesktopKeyboardArchetype(
  params: AutoMovieArchetypeDesktopKeyboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDesktopKeyboard.Affordance,
  AutoMovieArchetypeDesktopKeyboard.Dimension
> {
  const header = {
    type: "model",
    id: params.id ?? "keyboard",
    location: params.location,
    draw: drawKeyboardHardware("keyboard", params, seed),
  } as const;
  return declareKeyboard(header, "keyboard", KEYBOARD_HARDWARE_COLOR, undefined);
}
