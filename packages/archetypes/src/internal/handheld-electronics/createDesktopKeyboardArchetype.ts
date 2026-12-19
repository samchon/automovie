import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { KEYBOARD_HARDWARE_COLOR } from "./KEYBOARD_HARDWARE_COLOR";
import { declareKeyboard } from "./declareKeyboard";
import { drawKeyboardHardware } from "./drawKeyboardHardware";

/** A full-size desktop keyboard with a level key field and a marked home row. */
export function createDesktopKeyboardArchetype(
  params: AutoMovieArchetypeDesktopKeyboard.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDesktopKeyboard.Affordance,
  AutoMovieArchetypeDesktopKeyboard.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawKeyboardHardware("keyboard", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareKeyboard(
      dimensions.value,
      params.id,
      "keyboard",
      KEYBOARD_HARDWARE_COLOR,
    ),
  );
}
