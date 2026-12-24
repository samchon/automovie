import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { TRAY_BANDS } from "./TRAY_BANDS";
import { TRAY_MODELS } from "./TRAY_MODELS";
import { TRAY_UNITS } from "./TRAY_UNITS";

type Dimension = AutoMovieArchetypeTray.Dimension;

/** How far a basket's bar folds down where its author says nothing. Authored. */
const FOLD: number = 80;

/**
 * The dimensions of a tray or a basket: one of the read models whole, or an
 * author's own outside.
 */
export function drawTray(
  kind: AutoMovieArchetypeTray.Kind,
  params: Omit<AutoMovieArchetypeTray.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const { model } = params;
  const option = (
    of: AutoMovieArchetypeTray.Kind,
  ): IAutoMovieModelOption<Dimension> => {
    const models: Readonly<Record<string, IAutoMovieModelOption<Dimension>>> = {
      ...Object.fromEntries(
        Object.entries(TRAY_MODELS[of]).map(([name, figures]) => [
          name,
          { figures },
        ]),
      ),
      // A seed picks a maker's piece, never the author's own.
      ...(model === "specimen"
        ? {
            specimen: {
              limits: authoredLimits<Dimension>(TRAY_UNITS, {
                width: "Measure the outside along X.",
                depth: "Measure the outside along Z.",
                height: "Measure the rim above the base.",
              }),
            },
          }
        : {}),
    };
    return {
      bands: TRAY_BANDS[of],
      limits: {
        ...authoredLimits<Dimension>(TRAY_UNITS, {
          mass: "Measured tray or basket mass in kilograms.",
          wall: "Measured floor and wall thickness.",
          ...(of === "basket"
            ? {
                grip: "Measured carrying handle bar diameter.",
                clearance: "Measured carrying bar height above rim.",
              }
            : {}),
        }),
        ...(of === "basket"
          ? {
              fold: {
                ...angleLimit<Dimension>(
                  0,
                  90,
                  "The bar folds down toward the rim.",
                ),
                open: "minimum" as const,
              },
            }
          : {}),
      },
      choices: { model: { value: model, options: models } },
    };
  };
  return {
    family: "tray",
    units: TRAY_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: kind === "basket" ? { fold: FOLD, ...params } : params,
    choices: {
      kind: {
        value: kind,
        options: { tray: option("tray"), basket: option("basket") },
      },
    },
  };
}
