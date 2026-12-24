import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { BIN_MODELS } from "../street-fixtures/BIN_MODELS";
import { BIN_UNITS } from "./BIN_UNITS";
import { chooseBinModel } from "./chooseBinModel";

/** The sizes of a two-wheeled bin: one of its maker's, or its author's own. */
export function drawWheeledBin(
  params: AutoMovieArchetypeBin.IWheelieBinParams,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeBin.Dimension> {
  return {
    family: "bin",
    units: BIN_UNITS,
    seed,
    fixed: {
      ...params,
      wall: params.wall ?? BUILD.wall,
      bar: params.bar ?? BUILD.bar,
      wheelWidth: params.wheelWidth ?? BUILD.wheelWidth,
      lidTravel: params.lidTravel ?? BUILD.lidTravel,
    },
    // The authored axle is half as thick as the bar.
    ...(params.axle === undefined
      ? { laws: { axle: scaled(0.5, quantity<AutoMovieArchetypeBin.Dimension>("bar")) } }
      : {}),
    limits: {
      ...(params.axle === undefined
        ? {}
        : { axle: authoredLimit("m", "The wheels turn on a round axle.") }),
      wall: authoredLimit("m", "The body is a shell."),
      bar: authoredLimit("m", "The handle is a round bar."),
      wheelWidth: authoredLimit("m", "A wheel has a tread."),
      lidTravel: {
        ...authoredLimit("degrees", "The lid turns on its hinge."),
        maximum: 360,
      },
    },
    constraints: [
      {
        terms: { depth: 1, wheel: -1, wall: -4 },
        minimum: 0,
        reason: "The body stands on the ground ahead of its wheels.",
      },
      {
        terms: { height: 1, wheel: -1, wall: -4 },
        minimum: 0,
        reason: "The body holds something above its wheels.",
      },
    ],
    choices: {
      source: chooseBinModel(params, BIN_MODELS.wheelieBin, [
        "width", "depth", "height", "top", "overallDepth", "handle", "wheel", "mass",
      ]),
      parts: foreignSizes(BIN_UNITS, [
        "width", "depth", "height", "top", "overallDepth", "handle", "wheel", "mass", "wall", "bar", "axle", "wheelWidth", "lidTravel",
      ]),
    },
  };
}

/**
 * Authored construction where the author states none, metres and degrees. No
 * maker's sheet read gives it.
 */
const BUILD = { wall: 0.005, bar: 0.03, wheelWidth: 0.04, lidTravel: 180 } as const;
