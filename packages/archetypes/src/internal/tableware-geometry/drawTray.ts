import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeServingTray } from "../../models/props/household/AutoMovieArchetypeServingTray";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { modelChoice } from "../authored-measures/modelChoice";
import { TRAY_UNITS } from "./TRAY_UNITS";

type Dimension = AutoMovieArchetypeServingTray.Dimension;

/**
 * The sizes of a walled carrier: one of the read models whole, or an author's own
 * outside. What it has beside its well, its builder adds.
 *
 * @param models The read models it may be.
 */
export function drawTray(
  params: Readonly<Partial<Record<Dimension, number>>> & {
    readonly model?: string;
  },
  models: Readonly<Record<string, AutoMovieArchetypeServingTray.Figures>>,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { width, depth, height, wall, mass } = params;
  return {
    family: "tray",
    units: TRAY_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { width, depth, height, wall, mass },
    limits: authoredLimits<Dimension>(TRAY_UNITS, {
      mass: "Measured tray or basket mass in kilograms.",
      wall: "Measured floor and wall thickness.",
    }),
    choices: {
      model: modelChoice<Dimension>(params.model, models, TRAY_UNITS, {
        width: "Measure the outside along X.",
        depth: "Measure the outside along Z.",
        height: "Measure the rim above the base.",
      }),
    },
  };
}
