import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { modelChoice } from "../authored-measures/modelChoice";
import { TRAY_UNITS } from "./TRAY_UNITS";

type Dimension = AutoMovieArchetypeTray.Dimension;

/**
 * The dimensions of a walled carrier: one of the read models whole, or an
 * author's own outside.
 *
 * @param models The read models it may be.
 * @param carried The limits of the sizes it has beside its well.
 */
export function drawTray(
  params: Omit<AutoMovieArchetypeTray.IParams, "kind">,
  models: Readonly<Record<string, AutoMovieArchetypeTray.Figures>>,
  carried: Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  return {
    family: "tray",
    units: TRAY_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: params,
    limits: {
      ...authoredLimits<Dimension>(TRAY_UNITS, {
        mass: "Measured tray or basket mass in kilograms.",
        wall: "Measured floor and wall thickness.",
      }),
      ...carried,
    },
    choices: {
      parts: foreignSizes<Dimension>(TRAY_UNITS, [
        "width",
        "depth",
        "height",
        "wall",
        "mass",
        ...(Object.keys(carried) as Dimension[]),
      ]),
      model: modelChoice<Dimension>(params.model, models, TRAY_UNITS, {
        width: "Measure the outside along X.",
        depth: "Measure the outside along Z.",
        height: "Measure the rim above the base.",
      }),
    },
  };
}
