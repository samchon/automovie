import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import { KEYBOARD_HARDWARE_COLOR } from "./KEYBOARD_HARDWARE_COLOR";
import { declareKeyboard } from "./declareKeyboard";
import { declareLaptop } from "./declareLaptop";
import { drawKeyboardHardware } from "./drawKeyboardHardware";

/** A saved desktop keyboard, or a saved laptop with its lid fixed open. */
export function createKeyboardArchetype(
  params: AutoMovieArchetypeKeyboard.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeKeyboard.Affordance,
  AutoMovieArchetypeKeyboard.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawKeyboardHardware(params.kind, params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile<
    AutoMovieArchetypeKeyboard.Affordance,
    AutoMovieArchetypeKeyboard.Dimension
  >(
    params.kind === "laptop"
      ? declareLaptop(dimensions.value, params.id)
      : declareKeyboard(
          dimensions.value,
          params.id,
          "keyboard",
          KEYBOARD_HARDWARE_COLOR,
        ),
  );
}
