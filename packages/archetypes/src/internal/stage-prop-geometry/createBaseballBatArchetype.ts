import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
import type { AutoMovieArchetypeClub } from "../../models/weapons/AutoMovieArchetypeClub";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { withReference } from "../authored-measures/withReference";
import { CLUB_BUILD_HANDS } from "./CLUB_BUILD_HANDS";
import { CLUB_BUILD_MODELS } from "./CLUB_BUILD_MODELS";
import { CLUB_BUILD_UNITS } from "./CLUB_BUILD_UNITS";
import { CLUB_REFERENCE } from "./CLUB_REFERENCE";
import { CLUB_RULE_SOURCE } from "./CLUB_RULE_SOURCE";
import { declareBaseballBat } from "./declareBaseballBat";

type Dimension = AutoMovieArchetypeClub.Dimension;

/** How the parts of a bat follow one another along it. */
const FITS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { knobDiameter: 1, handleDiameter: -1 },
    minimum: 0,
    reason: "The knob stops the lower hand.",
  },
  {
    terms: { handleLength: 1, knobLength: -1 },
    minimum: 0,
    reason: "The handle rises from the knob.",
  },
  {
    terms: { length: 1, handleLength: -1, barrelLength: -1 },
    minimum: 0,
    reason: "The bat widens between its handle and its barrel.",
  },
  {
    terms: { diameter: 1, tipDiameter: -1 },
    minimum: 0,
    reason: "The barrel only narrows toward its tip.",
  },
  {
    terms: { sweet: 1, tipLength: -1 },
    minimum: 0,
    reason: "The ball meets the full barrel.",
  },
  {
    terms: { barrelLength: 1, sweet: -1 },
    minimum: 0,
    reason: "The ball meets the barrel.",
  },
];

/** Declare a baseball bat, one of the four measured or the author's own. */
export function createBaseballBatArchetype(
  params: AutoMovieArchetypeBaseballBat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBaseballBat.Affordance,
  Dimension
> {
  return declareBaseballBat(
    params,
    withReference<Dimension>(
      {
        family: "club",
        units: CLUB_BUILD_UNITS,
        seed,
        fixed: params,
        limits: {
          diameter: {
            minimum: 0,
            maximum: 2.61 * AutoMovieArchetypeUnits.INCH,
            open: "minimum",
            required: true,
            unit: "m",
            source: CLUB_RULE_SOURCE,
          },
          handleDiameter: {
            minimum: 0,
            maximum: "diameter",
            open: "both",
            required: true,
            unit: "m",
            source: "Measure the handle below the taper to the wider barrel.",
          },
          ...statedLimits<Dimension>(params, CLUB_BUILD_UNITS, {
            handleLength: "The bat has a handle.",
            tipDiameter: "The barrel ends in a tip.",
            hands: "The hands take a run of the handle.",
          }),
        },
        laws: openLaws<Dimension>(params, {
          // Authored: the slender part of a bat ends near three tenths of it.
          handleLength: scaled(0.3, quantity<Dimension>("length")),
          tipDiameter: scaled(1, quantity<Dimension>("diameter")),
          hands: {
            operator: "min",
            left: CLUB_BUILD_HANDS,
            right: difference(
              quantity<Dimension>("handleLength"),
              quantity<Dimension>("knobLength"),
            ),
          },
        }),
        constraints: [
          ...FITS,
          ...(params.hands === undefined
            ? []
            : [
                {
                  terms: { handleLength: 1, knobLength: -1, hands: -1 },
                  minimum: 0,
                  reason: "Both hands are on the handle.",
                },
              ]),
        ],
        choices: {
          kind: { value: "bat", options: { bat: {} } },
          model: {
            value: params.model,
            options: {
              s154: { figures: CLUB_BUILD_MODELS.bat.s154 },
              s155: { figures: CLUB_BUILD_MODELS.bat.s155 },
              t153: { figures: CLUB_BUILD_MODELS.bat.t153 },
              t156: { figures: CLUB_BUILD_MODELS.bat.t156 },
              specimen: {
                limits: authoredLimits<Dimension>(CLUB_BUILD_UNITS, {
                  length: "The author's bat has a length.",
                  mass: "Weigh the author's bat.",
                }),
              },
            },
          },
        },
      },
      CLUB_REFERENCE.bat,
    ),
  );
}
