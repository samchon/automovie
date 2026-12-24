import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { CRICKET_BAT_REFERENCE } from "./CRICKET_BAT_REFERENCE";
import { CRICKET_BAT_UNITS } from "./CRICKET_BAT_UNITS";
import { declareCricketBat } from "./declareCricketBat";

type Dimension = AutoMovieArchetypeCricketBat.Dimension;

/** Declare a cricket bat. */
export function createCricketBatArchetype(
  params: AutoMovieArchetypeCricketBat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCricketBat.Affordance, Dimension> {
  return declareCricketBat(
    withReference<Dimension>(
      {
        family: "cricketBat",
        units: CRICKET_BAT_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(CRICKET_BAT_UNITS, {
            mass: "The bat has a weight.",
            handleDiameter: "The hands close round the handle.",
            head: "The bat has a blade.",
            ridge: "The blade has a spine.",
            crown: "The face has a flat middle.",
          }),
          camber: ruleLimit("m", 0, null, "A face is flat or rounded."),
          bow: ruleLimit(
            "m",
            0,
            null,
            "A blade is straight or bowed forward at its ends.",
          ),
        },
        laws: {
          // The Laws' longest handle takes 52% of the bat's length.
          head: scaled(0.48, quantity<Dimension>("length")),
          // Authored: a narrow spine, and a face that is flat over its middle half.
          ridge: scaled(0.15, quantity<Dimension>("width")),
          crown: scaled(0.5, quantity<Dimension>("width")),
        },
        constraints: [
          {
            terms: { length: 1, head: -1 },
            minimum: 0.001,
            reason: "The handle rises out of the blade.",
          },
          {
            terms: { head: 1, shoulder: -1, swell: -1 },
            minimum: 0.001,
            reason: "The blade is thickest below its shoulders.",
          },
          {
            terms: { depth: 1, edge: -1, camber: -1 },
            minimum: 0,
            reason: "The spine stands behind the edges.",
          },
          {
            terms: { depth: 1, toeDepth: -1 },
            minimum: 0,
            reason: "The blade thins toward its toe.",
          },
          {
            terms: { depth: 1, shoulderDepth: -1 },
            minimum: 0,
            reason: "The blade thins toward its shoulders.",
          },
          {
            terms: { width: 1, ridge: -1 },
            minimum: 0,
            reason: "The spine is no broader than the blade.",
          },
          {
            terms: { width: 1, crown: -1 },
            minimum: 0,
            reason: "The face's middle is no broader than the blade.",
          },
        ],
      },
      CRICKET_BAT_REFERENCE,
    ),
    params,
  );
}
