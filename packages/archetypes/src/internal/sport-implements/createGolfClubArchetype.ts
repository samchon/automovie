import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { GOLF_CLUB_BANDS } from "./GOLF_CLUB_BANDS";
import { GOLF_CLUB_RANDA_SOURCE } from "./GOLF_CLUB_RANDA_SOURCE";
import { GOLF_CLUB_REFERENCE } from "./GOLF_CLUB_REFERENCE";
import { GOLF_CLUB_UNITS } from "./GOLF_CLUB_UNITS";
import { declareGolfClub } from "./declareGolfClub";

type Dimension = AutoMovieArchetypeGolfClub.Dimension;

const INCH: number = AutoMovieArchetypeUnits.INCH;

/** Declare a golf club. */
export function createGolfClubArchetype(
  params: AutoMovieArchetypeGolfClub.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGolfClub.Affordance,
  Dimension
> {
  return declareGolfClub(
    withReference<Dimension>(
      {
        family: "golfClub",
        units: GOLF_CLUB_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(GOLF_CLUB_UNITS, {
            headWidth: "Measure the head from heel to toe.",
            headDepth: "Measure the head from its face to its back.",
            headHeight: "Measure the head from its sole to its top.",
            shaftDiameter: "Measure the shaft below the grip.",
            gripLength: "Measure the grip along the shaft.",
            mass: "Weigh the club.",
          }),
          gripDiameter: {
            unit: "m",
            minimum: 0,
            open: "minimum",
            maximum: 1.75 * INCH,
            required: true,
            source: "R&A Equipment Rules 2.3b(iii), grip diameter",
          },
          loft: {
            unit: "degrees",
            minimum: 0,
            maximum: 90,
            open: "maximum",
            required: true,
            source: "A face stands upright or leans back.",
          },
          lie: {
            unit: "degrees",
            minimum: 0,
            maximum: 90,
            open: "minimum",
            required: true,
            source: "A shaft stands square to the sole or leans to the player.",
          },
        },
        laws: {
          lean: difference(90, quantity<Dimension>("lie")),
          loftRest: difference(90, quantity<Dimension>("loft")),
          faceRise: {
            type: "projection",
            length: "headHeight",
            angle: "loftRest",
          },
          faceRun: { type: "projection", length: "headHeight", angle: "loft" },
          // How far the face leans back between the sole and the top.
          setback: {
            operator: "/",
            left: {
              operator: "*",
              left: quantity<Dimension>("headHeight"),
              right: quantity<Dimension>("faceRise"),
            },
            right: quantity<Dimension>("faceRun"),
          },
        },
        constraints: [
          {
            terms: { hoselDiameter: 1, shaftDiameter: -1 },
            minimum: 0,
            reason: "The hosel takes the shaft.",
          },
          {
            terms: {
              length: 1,
              headHeight: -1,
              hoselLength: -1,
              gripLength: -1,
            },
            minimum: 0,
            reason: "The shaft shows between the hosel and the grip.",
          },
          ...(params.kind === "driver"
            ? [
                {
                  terms: { headDepth: 1, setback: -1 },
                  minimum: 0,
                  reason: "The driver's face leans back over its own head.",
                },
              ]
            : []),
        ],
        choices: {
          kind: {
            value: params.kind,
            options: {
              driver: { bands: GOLF_CLUB_BANDS.driver },
              iron: {
                bands: GOLF_CLUB_BANDS.iron,
                limits: {
                  length: ruleLimit(
                    "m",
                    18 * INCH,
                    48 * INCH,
                    `${GOLF_CLUB_RANDA_SOURCE}, 2.1c: at least 18 in and at most 48 in long`,
                  ),
                },
              },
              putter: { bands: GOLF_CLUB_BANDS.putter },
            },
          },
        },
      },
      GOLF_CLUB_REFERENCE[params.kind],
    ),
    params,
  );
}
