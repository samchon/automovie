import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { modelChoice } from "../authored-measures/modelChoice";
import { withReference } from "../authored-measures/withReference";
import { CUE_BANDS } from "./CUE_BANDS";
import { CUE_BUTTS } from "./CUE_BUTTS";
import { CUE_REFERENCE } from "./CUE_REFERENCE";
import { CUE_SHAFTS } from "./CUE_SHAFTS";
import { CUE_UNITS } from "./CUE_UNITS";
import { declareCue } from "./declareCue";

type Dimension = AutoMovieArchetypeCue.Dimension;

/** One half's weight, which no maker states. */
/** Declare a two-piece pool cue. */
export function createCueArchetype(
  params: AutoMovieArchetypeCue.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCue.Affordance,
  Dimension
> {
  const { piece = "whole", ...stated } = params;
  return declareCue(
    withReference<Dimension>(
      {
        family: "cue",
        units: CUE_UNITS,
        seed,
        fixed: stated,
        // A whole cue is weighed; a half weighs what its author says.
        bands: piece === "whole" ? CUE_BANDS : {},
        limits: authoredLimits<Dimension>(CUE_UNITS, { mass: "Weigh what is declared." }),
        constraints: [
          {
            terms: {
              length: 1,
              buttLength: -1,
              collar: -1,
              taper: -1,
              ferrule: -1,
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
          buttSize: modelChoice<Dimension>(params.buttSize, CUE_BUTTS, CUE_UNITS, {
            butt: "The rear hand closes round the butt.",
          }),
          shaft: modelChoice<Dimension>(params.shaft, CUE_SHAFTS, CUE_UNITS, {
            tip: "The tip meets the ball.",
          }),
        },
      },
      CUE_REFERENCE,
    ),
    { ...params, piece },
  );
}
