import type {
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";
import { TRAY_BANDS } from "./TRAY_BANDS";
import { TRAY_MODELS } from "./TRAY_MODELS";
import { TRAY_UNITS } from "./TRAY_UNITS";

const POSITIVE_LENGTH: IAutoMovieModelLimit<AutoMovieArchetypeTray.Dimension> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Measured tray or basket construction dimension in metres.",
};

const POSITIVE_MASS: IAutoMovieModelLimit<AutoMovieArchetypeTray.Dimension> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "kg",
  source: "Measured tray or basket mass in kilograms.",
};

/** The dimensions of a tray or a basket, one of the read models whole. */
export function drawTray(
  kind: AutoMovieArchetypeTray.Kind,
  params: Omit<AutoMovieArchetypeTray.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeTray.Dimension,
  { kind: AutoMovieArchetypeTray.Kind; model?: AutoMovieArchetypeTray.Model }
> {
  const { model, id: _id, location: _location, ...fixed } = params;
  const option = (
    of: AutoMovieArchetypeTray.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeTray.Dimension> => ({
    bands: TRAY_BANDS[of],
    limits: {
      mass: POSITIVE_MASS,
      wall: {
        ...POSITIVE_LENGTH,
        maximum: "height",
        open: "both",
        source: "Measured floor and wall thickness.",
      },
      ...(of === "basket"
        ? {
            grip: {
              ...POSITIVE_LENGTH,
              source: "Measured carrying handle bar diameter.",
            },
            clearance: {
              ...POSITIVE_LENGTH,
              source: "Measured carrying bar height above rim.",
            },
          }
        : {}),
    },
    choices: {
      model: {
        value: model,
        options: Object.fromEntries(
          Object.entries(TRAY_MODELS[of]).map(([name, figures]) => [
            name,
            { figures },
          ]),
        ),
      },
    },
  });
  return {
    family: "tray",
    units: TRAY_UNITS,
    seed,
    fixed,
    constraints: [
      {
        terms: { wall: 2, width: -1 },
        maximum: 0,
        reason: "Side walls must fit inside the outer width.",
      },
      {
        terms: { wall: 2, depth: -1 },
        maximum: 0,
        reason: "Front and back walls must fit inside the outer depth.",
      },
      {
        terms: { wall: 1, grip: 1, depth: -1 },
        maximum: 0,
        reason: "Basket carrying bar posts must leave a positive span.",
      },
      {
        terms: { grip: 0.5, clearance: -1 },
        maximum: 0,
        reason: "Basket carrying bar must clear the rim.",
      },
    ],
    choices: {
      kind: {
        value: kind,
        options: { tray: option("tray"), basket: option("basket") },
      },
    },
  };
}
