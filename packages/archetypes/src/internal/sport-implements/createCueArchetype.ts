import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { CUE_BANDS } from "./CUE_BANDS";
import { CUE_BUTTS } from "./CUE_BUTTS";
import { CUE_REFERENCE } from "./CUE_REFERENCE";
import { CUE_SHAFTS } from "./CUE_SHAFTS";
import { CUE_UNITS } from "./CUE_UNITS";
import { declareCue } from "./declareCue";

type Dimension = AutoMovieArchetypeCue.Dimension;

/** One half's weight, which no maker states. */
const HALF = authoredLimits<Dimension>(CUE_UNITS, {
  mass: "Weigh the half that is declared.",
});

/** Declare a two-piece pool cue. */
export function createCueArchetype(
  params: AutoMovieArchetypeCue.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCue.Affordance,
  Dimension
> {
  const { piece = "whole", ...stated } = params;
  return declareCue(withReference<Dimension>({
    family: "cue",
    units: CUE_UNITS,
    seed,
    fixed: stated,
    limits: {
      length: ruleLimit(
        "m",
        40 * AutoMovieArchetypeUnits.INCH,
        null,
        "WPA Recommended Equipment Specifications 17: a cue at least 40 in long (https://wpapool.com/wp-content/uploads/2024/01/RECOMMENDED-EQUIPMENT-SPECIFICATIONS.pdf)",
      ),
    },
    constraints: [
      {
        terms: {
          length: 1, buttLength: -1, collar: -1, taper: -1, ferrule: -1,
          leather: -1,
        },
        minimum: 0,
        reason: "The shaft tapers between its collar and its tip.",
      },
      {
        terms: { buttLength: 1, collar: -1 },
        minimum: 0,
        reason: "The collar is the butt's end.",
      },
      {
        terms: { butt: 1, joint: -1 },
        minimum: 0,
        reason: "The butt narrows to the joint.",
      },
      {
        terms: { joint: 1, tip: -1 },
        minimum: 0,
        reason: "The shaft narrows to the tip.",
      },
      {
        terms: { joint: 1, pin: -1 },
        minimum: 0,
        reason: "The pin screws into the shaft's collar.",
      },
    ],
    choices: {
      piece: {
        value: piece,
        options: {
          whole: { bands: CUE_BANDS },
          butt: { limits: HALF },
          shaft: { limits: HALF },
        },
      },
      buttSize: {
        value: params.buttSize,
        options: {
          standard: { figures: CUE_BUTTS.standard },
          skinny: { figures: CUE_BUTTS.skinny },
          average: { figures: CUE_BUTTS.average },
        },
      },
      shaft: {
        value: params.shaft,
        options: {
          "11.5mm": { figures: CUE_SHAFTS["11.5mm"] },
          "12mm": { figures: CUE_SHAFTS["12mm"] },
          "12.5mm": { figures: CUE_SHAFTS["12.5mm"] },
          "13mm": { figures: CUE_SHAFTS["13mm"] },
        },
      },
    },
  }, CUE_REFERENCE), { ...params, piece });
}
