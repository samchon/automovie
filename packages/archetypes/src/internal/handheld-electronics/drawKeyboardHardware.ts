import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { DESKTOP_KEYBOARD_MODELS } from "./DESKTOP_KEYBOARD_MODELS";
import type { IKeyboardHardwareInputs } from "./IKeyboardHardwareInputs";
import { KEYBOARD_HARDWARE_PITCH } from "./KEYBOARD_HARDWARE_PITCH";
import { KEYBOARD_HARDWARE_ROWS } from "./KEYBOARD_HARDWARE_ROWS";
import { KEYBOARD_HARDWARE_UNITS } from "./KEYBOARD_HARDWARE_UNITS";
import { LAPTOP_MODELS } from "./LAPTOP_MODELS";

type Dimension = AutoMovieArchetypeDesktopKeyboard.Dimension;

/** What a maker states of each kind and an author's own one states too. */
const FIXES = {
  keyboard: ["width", "depth", "height", "mass"],
  laptop: ["width", "depth", "closedHeight", "mass"],
} as const;

const MODELS = {
  keyboard: DESKTOP_KEYBOARD_MODELS,
  laptop: LAPTOP_MODELS,
} as const;

/** The block of the keys in pitches. */
const BLOCK = {
  deep: KEYBOARD_HARDWARE_ROWS.length,
  wide: Math.max(
    ...KEYBOARD_HARDWARE_ROWS.map(({ keys }) =>
      keys.reduce((sum, [, width]) => sum + width, 0),
    ),
  ),
} as const;

/**
 * The dimensions of a keyboard or a laptop: a maker's model whole, or the
 * author's own sizes.
 */
export function drawKeyboardHardware(
  kind: keyof typeof FIXES,
  params: IKeyboardHardwareInputs,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  return {
    family: kind,
    units: KEYBOARD_HARDWARE_UNITS,
    seed,
    fixed: params,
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
      { terms: { depth: 1, margin: -1 }, minimum: BLOCK.deep * KEYBOARD_HARDWARE_PITCH, reason: "All five key rows fit behind the typing edge." },
      { terms: { width: 1, margin: -2 }, minimum: BLOCK.wide * KEYBOARD_HARDWARE_PITCH, reason: "The ANSI block spans fifteen key pitches." },
    ],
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
                Object.entries<Readonly<Partial<Record<Dimension, number>>>>(
                  MODELS[kind],
                ).map(([model, figures]) => [model, { figures }]),
              ),
            },
          },
          fixes: FIXES[kind],
        },
      ),
    },
  };
}
