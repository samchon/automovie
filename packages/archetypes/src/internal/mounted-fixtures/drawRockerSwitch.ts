import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { pickSizes } from "../authored-measures/pickSizes";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { SWITCH_BANDS } from "./SWITCH_BANDS";
import { SWITCH_LIMITS } from "./SWITCH_LIMITS";
import { SWITCH_UNITS } from "./SWITCH_UNITS";

/** The sizes of a rocker switch. */
export function drawRockerSwitch(
  params: AutoMovieArchetypeSwitch.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  return {
    family: "switch",
    units: SWITCH_UNITS,
    seed,
    fixed: pickSizes<Dimension, number>(params, Object.keys(SWITCH_UNITS) as Dimension[]),
    bands: SWITCH_BANDS.rocker,
    limits: {
      ...SWITCH_LIMITS,
      size: authoredLimit("m", "The rocker's face has a height."),
      width: authoredLimit("m", "The rocker's face has a width."),
      tilt: authoredLimit("degrees", "The rocker tilts."),
    },
    laws: {
      tiltDip: { type: "projection", length: "size", angle: "tilt", axis: "across" },
    },
    constraints: [
      {
        terms: { plateDepth: 1, tiltDip: -0.5 },
        minimum: 0,
        reason: "A pressed end stays off the wall.",
      },
    ],
    choices: {
      parts: foreignSizes(SWITCH_UNITS, [
        "height",
        "size",
        "width",
        "tilt",
        "tiltDip",
        "faceDepth",
        "plateDepth",
        "margin",
        "mass",
      ]),
    },
  };
}

type Dimension = AutoMovieArchetypeSwitch.Dimension;
