import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { openLaws } from "../authored-measures/openLaws";
import { statedLimits } from "../authored-measures/statedLimits";
import { withReference } from "../authored-measures/withReference";
import { SURFBOARD_FIN_REFERENCE } from "./SURFBOARD_FIN_REFERENCE";
import { SURFBOARD_LAWS } from "./SURFBOARD_LAWS";
import { SURFBOARD_MODELS } from "./SURFBOARD_MODELS";
import { SURFBOARD_REFERENCE } from "./SURFBOARD_REFERENCE";
import { SURFBOARD_UNITS } from "./SURFBOARD_UNITS";
import { declareSurfboard } from "./declareSurfboard";

type Dimension = AutoMovieArchetypeSurfboard.Dimension;

/** A distance of the rider's from the board's middle, which an author may give. */
const place = (required: boolean): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "An authored distance on the deck from the board's middle.",
  ...(required ? { required: true } : {}),
});

/** Declare a shortboard, a maker's or one of its author's own sizes. */
export function createSurfboardArchetype(
  params: AutoMovieArchetypeSurfboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSurfboard.Affordance,
  Dimension
> {
  const { model, fins = "none" } = params;
  // The palms stand by both of their distances or not at all.
  const palms: boolean =
    params.palmAhead !== undefined || params.palmSpacing !== undefined;
  return declareSurfboard(
    withReference<Dimension>(
      {
        family: "surfboard",
        units: SURFBOARD_UNITS,
        seed,
        fixed: params,
        laws: openLaws<Dimension>(params, SURFBOARD_LAWS),
        limits: {
          ...statedLimits<Dimension>(
            params,
            SURFBOARD_UNITS,
            Object.fromEntries(
              Object.keys(SURFBOARD_LAWS).map((key) => [
                key,
                `The board has a ${key}.`,
              ]),
            ),
          ),
          mass: authoredLimit("kg", "Weigh the finished item in kilograms."),
          frontFoot: place(false),
          rearFoot: place(false),
          palmAhead: place(palms),
          palmSpacing: place(palms),
          proneBehind: place(false),
        },
        constraints: [
          {
            terms: { length: 0.5, deckLength: -0.5, gauge: -1 },
            minimum: 0,
            reason: "The level deck ends before the nose and tail are measured.",
          },
          {
            terms: { width: 1, frontWidth: -1 },
            minimum: 0,
            reason: "The board is widest at its middle.",
          },
          {
            terms: { width: 1, rearWidth: -1 },
            minimum: 0,
            reason: "The board is widest at its middle.",
          },
          {
            terms: { noseRocker: 1, noseRise: -1 },
            minimum: 0,
            reason: "The nose rises to its tip.",
          },
          {
            terms: { tailRocker: 1, tailRise: -1 },
            minimum: 0,
            reason: "The tail rises to its end.",
          },
          {
            terms: { thickness: 0.5, railRound: -1 },
            minimum: 0,
            reason: "A rail is rounded within half the thickness.",
          },
          // @todo Geometry's relation `apart` finds no depth between two sites that
          // overlap in one plane. One that measures such an overlap replaces this row.
          ...(palms
            ? [
                {
                  terms: { palmSpacing: 1, palmWidth: -1 },
                  minimum: 0,
                  reason: "The palms lie side by side.",
                },
              ]
            : []),
        ],
        choices: {
          model: {
            value: model,
            // A board drawn from the seed is one of the maker's.
            options:
              model === "specimen"
                ? {
                    specimen: {
                      limits: authoredLimits<Dimension>(SURFBOARD_UNITS, {
                        length: "The specimen has a length.",
                        width: "The specimen has a width.",
                        thickness: "The specimen has a thickness.",
                      }),
                    },
                  }
                : {
                    "5'10": { figures: SURFBOARD_MODELS["5'10"] },
                    "6'0": { figures: SURFBOARD_MODELS["6'0"] },
                    "6'2": { figures: SURFBOARD_MODELS["6'2"] },
                  },
          },
          // A board without fins reports the size of one.
          ...(fins === "none"
            ? {
                fins: {
                  value: fins,
                  options: {
                    none: {},
                    finned: {
                      limits: authoredLimits<Dimension>(
                        SURFBOARD_UNITS,
                        Object.fromEntries(
                          Object.keys(SURFBOARD_FIN_REFERENCE).map((key) => [
                            key,
                            `A fin has a ${key}.`,
                          ]),
                        ),
                      ),
                    },
                  },
                },
              }
            : {}),
        },
      },
      {
        ...SURFBOARD_REFERENCE,
        ...(fins === "none" ? {} : SURFBOARD_FIN_REFERENCE),
      },
    ),
    params,
  );
}
