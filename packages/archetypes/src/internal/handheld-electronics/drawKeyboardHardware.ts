import { KEYBOARD_HARDWARE_PITCH } from "./KEYBOARD_HARDWARE_PITCH";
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
): IAutoMovieModelDraw<AutoMovieArchetypeKeyboard.Dimension> {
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
    limits: {
      margin: { required: true, minimum: 0, maximum: null, unit: "m", source: "Inset from the typing edge and sides." },
      ...(kind === "laptop" ? {
        lidThickness: { required: true, minimum: 0, maximum: "closedHeight", open: "both", unit: "m", source: "The deck and display both have positive thickness." },
        lidMass: { required: true, minimum: 0, maximum: "mass", open: "both", unit: "kg", source: "Display assembly within the weighed laptop." },
        opening: { required: true, minimum: 0, maximum: 180, open: "minimum", unit: "degrees", source: "Opening from closed to flat." },
      } as const : {}),
    },
    laws: kind === "laptop" ? {
      height: { operator: "-", left: { dimension: "closedHeight" }, right: { dimension: "lidThickness" } },
    } : {},
    constraints: [
      { terms: { depth: 1, margin: -1 }, minimum: 5 * KEYBOARD_HARDWARE_PITCH, reason: "All five key rows fit behind the typing edge." },
      { terms: { width: 1, margin: -2 }, minimum: 15 * KEYBOARD_HARDWARE_PITCH, reason: "The ANSI block spans fifteen key pitches." },
    ],
    choices: {
      kind: {
        value: kind,
        options: { keyboard: option("keyboard"), laptop: option("laptop") },
      },
    },
  };
}
