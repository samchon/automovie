import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
import { angleLimit } from "../authored-measures/angleLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { projected } from "../authored-measures/projected";
import { withReference } from "../authored-measures/withReference";
import { SKATEBOARD_MODELS } from "./SKATEBOARD_MODELS";
import { SKATEBOARD_REFERENCE } from "./SKATEBOARD_REFERENCE";
import { SKATEBOARD_UNITS } from "./SKATEBOARD_UNITS";
import { declareSkateboard } from "./declareSkateboard";

/** Declare a skateboard. */
export function createSkateboardArchetype(
  params: AutoMovieArchetypeSkateboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSkateboard.Affordance,
  Dimension
> {
  return declareSkateboard(
    withReference<Dimension>(
      {
        family: "skateboard",
        units: SKATEBOARD_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(SKATEBOARD_UNITS, {
            mass: "Weigh the complete assembly in kilograms.",
            tread: "A wheel has a width.",
            baseplate: "A truck has a length.",
          }),
          kick: angleLimit(0, 60, "The deck's ends rise from its flat middle."),
          lean: angleLimit(1, 45, "The bushings let the deck lean over a truck."),
          pivot: angleLimit(
            0,
            90,
            "A truck pivots about an axis between level and upright.",
          ),
        },
        laws: {
          noseReach: projected("nose", "kick"),
          tailReach: projected("tail", "kick"),
        },
        constraints: [
          {
            terms: { width: 1, corner: -2 },
            minimum: 0,
            reason: "The rounded corners of an end lie side by side.",
          },
          {
            terms: { nose: 1, corner: -1 },
            minimum: 0,
            reason: "The nose is as long as its rounded corners.",
          },
          {
            terms: { tail: 1, corner: -1 },
            minimum: 0,
            reason: "The tail is as long as its rounded corners.",
          },
          {
            terms: { width: 1, tread: -2 },
            minimum: 0,
            reason: "A truck has a hanger between its wheels.",
          },
        ],
        choices: {
          model: {
            value: params.model,
            options: {
              "7.75x31.75": { figures: SKATEBOARD_MODELS["7.75x31.75"] },
              "8.5x33.5": { figures: SKATEBOARD_MODELS["8.5x33.5"] },
              specimen: {
                limits: authoredLimits<Dimension>(SKATEBOARD_UNITS, {
                  width: "The author's deck has a width.",
                  length: "The author's deck has a length.",
                  wheelbase: "The author's deck has a wheelbase.",
                }),
              },
            },
          },
        },
      },
      SKATEBOARD_REFERENCE,
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeSkateboard.Dimension;
