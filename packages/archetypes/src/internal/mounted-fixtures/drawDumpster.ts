import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { BIN_MODELS } from "../street-fixtures/BIN_MODELS";
import { BIN_UNITS } from "./BIN_UNITS";
import { chooseBinModel } from "./chooseBinModel";

/** The sizes of a front-load dumpster: one of its maker's, or its author's own. */
export function drawDumpster(
  params: AutoMovieArchetypeBin.IDumpsterParams,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeBin.Dimension> {
  return {
    family: "bin",
    units: BIN_UNITS,
    seed,
    fixed: {
      ...params,
      wall: params.wall ?? BUILD.wall,
      lidThickness: params.lidThickness ?? BUILD.lidThickness,
      lidTravel: params.lidTravel ?? BUILD.lidTravel,
      pocketWidth: params.pocketWidth ?? BUILD.pocketWidth,
      pocketHeight: params.pocketHeight ?? BUILD.pocketHeight,
    },
    laws: {
      waist: scaled(
        0.5,
        difference(
          quantity<AutoMovieArchetypeBin.Dimension>("height"),
          quantity("lidThickness"),
        ),
      ),
    },
    limits: {
      waist: authoredLimit("m", "The body stands on a narrower base."),
      wall: authoredLimit("m", "The body is a shell."),
      lidThickness: authoredLimit("m", "The lid is a sheet."),
      pocketWidth: authoredLimit("m", "A fork pocket has a width."),
      pocketHeight: authoredLimit("m", "A fork pocket has a height."),
      lidTravel: {
        ...authoredLimit("degrees", "The opened lid hangs down behind the back."),
        maximum: 270,
      },
    },
    constraints: [
      {
        terms: { height: 1, lidThickness: -1, waist: -1 },
        minimum: 0,
        open: "minimum",
        reason: "The body widens under its lid.",
      },
      {
        terms: { width: 1, pocketWidth: -2, wall: -4 },
        minimum: 0,
        reason: "The body stands between its two fork pockets.",
      },
      {
        terms: { pocketWidth: 1, wall: -2 },
        minimum: 0,
        open: "minimum",
        reason: "A fork pocket is open between its two sides.",
      },
      {
        terms: { pocketHeight: 1, wall: -2 },
        minimum: 0,
        open: "minimum",
        reason: "A fork pocket is open between its top and its bottom.",
      },
      {
        terms: { depth: 1, baseDepth: -1 },
        minimum: 0,
        reason: "The body is no deeper at its base than at its lid.",
      },
      {
        terms: { baseDepth: 1, wall: -4 },
        minimum: 0,
        reason: "The base is hollow.",
      },
      {
        terms: { top: 1, height: -1 },
        minimum: 0,
        reason: "The lid sheds rain toward the front.",
      },
    ],
    choices: {
      source: chooseBinModel(params, BIN_MODELS.dumpster, [
        "width", "depth", "height", "top", "baseDepth", "mass",
      ]),
      parts: foreignSizes(BIN_UNITS, [
        "width", "depth", "height", "top", "baseDepth", "mass", "wall", "waist", "lidThickness", "lidTravel", "pocketWidth", "pocketHeight",
      ]),
    },
  };
}

/**
 * Authored construction where the author states none, metres and degrees. No
 * maker's sheet read gives it.
 */
const BUILD = {
  wall: 0.004,
  lidThickness: 0.03,
  lidTravel: 180,
  pocketWidth: 0.12,
  pocketHeight: 0.18,
} as const;
