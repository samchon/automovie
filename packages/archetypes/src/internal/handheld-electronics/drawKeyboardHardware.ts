import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeKeyboard } from "../../models/props/instrument/AutoMovieArchetypeKeyboard";
import { specimenChoice } from "../authored-measures/specimenChoice";
import type { IKeyboardHardwareInputs } from "./IKeyboardHardwareInputs";
import { KEYBOARD_HARDWARE_MODELS } from "./KEYBOARD_HARDWARE_MODELS";
import { KEYBOARD_HARDWARE_PITCH } from "./KEYBOARD_HARDWARE_PITCH";
import { KEYBOARD_HARDWARE_UNITS } from "./KEYBOARD_HARDWARE_UNITS";

type Dimension = AutoMovieArchetypeKeyboard.Dimension;

/** What a maker states of each kind and an author's own one states too. */
const FIXES = {
  keyboard: ["width", "depth", "height", "mass"],
  laptop: ["width", "depth", "closedHeight", "mass"],
} as const;

/**
 * The dimensions of a keyboard or a laptop: a maker's model whole, or the
 * author's own sizes.
 */
export function drawKeyboardHardware(
  kind: AutoMovieArchetypeKeyboard.Kind,
  params: IKeyboardHardwareInputs,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const option = (
    of: AutoMovieArchetypeKeyboard.Kind,
  ): IAutoMovieModelOption<Dimension> => ({
    choices: {
      sizes: specimenChoice<Dimension>(
        params.sizes,
        {},
        KEYBOARD_HARDWARE_UNITS,
        undefined,
        {
          choices: {
            model: {
              value: params.model,
              options: Object.fromEntries(
                Object.entries<AutoMovieArchetypeKeyboard.Figures>(
                  KEYBOARD_HARDWARE_MODELS[of],
                ).map(([model, figures]) => [model, { figures }]),
              ),
            },
          },
          fixes: FIXES[of],
        },
      ),
    },
  });
  const {
    width, depth, height, mass, closedHeight, lidThickness, lidMass, opening, margin,
  } = params;
  return {
    family: "keyboard",
    units: KEYBOARD_HARDWARE_UNITS,
    seed,
    fixed: {
      width, depth, height, mass, closedHeight, lidThickness, lidMass, opening, margin,
    },
    limits: {
      margin: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Inset from the typing edge and sides.",
      },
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
