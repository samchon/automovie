import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import { KEYBOARD_HARDWARE_MODELS } from "./KEYBOARD_HARDWARE_MODELS";
import { KEYBOARD_HARDWARE_UNITS } from "./KEYBOARD_HARDWARE_UNITS";

/** The dimensions of a keyboard or a laptop, one of the read models whole. */
export function drawKeyboardHardware(
  kind: AutoMovieArchetypeKeyboard.Kind,
  params: Omit<AutoMovieArchetypeKeyboard.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeKeyboard.Dimension,
  {
    kind: AutoMovieArchetypeKeyboard.Kind;
    model?: AutoMovieArchetypeKeyboard.Model;
  }
> {
  const option = (
    of: AutoMovieArchetypeKeyboard.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeKeyboard.Dimension> => ({
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries(KEYBOARD_HARDWARE_MODELS[of]).map(
            ([model, figures]) => [model, { figures }],
          ),
        ),
      },
    },
  });
  return {
    family: "keyboard",
    units: KEYBOARD_HARDWARE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: { keyboard: option("keyboard"), laptop: option("laptop") },
      },
    },
  };
}
