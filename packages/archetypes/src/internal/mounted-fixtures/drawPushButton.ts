import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { pickSizes } from "../authored-measures/pickSizes";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { SWITCH_BANDS } from "./SWITCH_BANDS";
import { SWITCH_LIMITS } from "./SWITCH_LIMITS";
import { SWITCH_UNITS } from "./SWITCH_UNITS";

/** The sizes of a round push button. */
export function drawPushButton(
  params: AutoMovieArchetypeSwitch.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const across = authoredLimit<Dimension>("m", "The button has a diameter.");
  return {
    family: "switch",
    units: SWITCH_UNITS,
    seed,
    fixed: pickSizes<Dimension, number>(params, Object.keys(SWITCH_UNITS) as Dimension[]),
    bands: SWITCH_BANDS.button,
    limits: {
      ...SWITCH_LIMITS,
      size: across,
      width: across,
      travel: authoredLimit("m", "The button goes in."),
    },
    constraints: [
      {
        terms: { plateDepth: 1, travel: -1 },
        minimum: 0,
        reason: "A pressed button stays off the wall.",
      },
      {
        terms: { faceDepth: 1, travel: -1 },
        minimum: 0,
        reason: "A pressed button stays proud of its plate.",
      },
      {
        terms: { size: 1, width: -1 },
        minimum: 0,
        maximum: 0,
        reason: "A round button is as wide as it is high.",
      },
    ],
    choices: {
      parts: foreignSizes(SWITCH_UNITS, [
        "height",
        "size",
        "width",
        "travel",
        "faceDepth",
        "plateDepth",
        "margin",
        "mass",
      ]),
    },
  };
}

type Dimension = AutoMovieArchetypeSwitch.Dimension;
