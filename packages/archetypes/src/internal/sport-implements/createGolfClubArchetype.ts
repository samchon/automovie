import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { projected } from "../authored-measures/projected";
import { quantity } from "../authored-measures/quantity";
import { withReference } from "../authored-measures/withReference";
import { GOLF_CLUB_BANDS } from "./GOLF_CLUB_BANDS";
import { GOLF_CLUB_HEADS } from "./GOLF_CLUB_HEADS";
import { GOLF_CLUB_REFERENCE } from "./GOLF_CLUB_REFERENCE";
import { GOLF_CLUB_SHAFT } from "./GOLF_CLUB_SHAFT";
import { GOLF_CLUB_UNITS } from "./GOLF_CLUB_UNITS";
import { declareGolfClub } from "./declareGolfClub";
import { SPORT_COLORS } from "./SPORT_COLORS";

/** Declare a golf club. */
export function createGolfClubArchetype(
  params: AutoMovieArchetypeGolfClub.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGolfClub.Affordance,
  Dimension
> {
  const { kind } = params;
  const head = kind === undefined ? undefined : GOLF_CLUB_HEADS[kind];
  const back = params.back ?? head?.back ?? "leaning";
  return declareGolfClub(
    withReference<Dimension>(
      {
        family: "golfClub",
        units: GOLF_CLUB_UNITS,
        seed,
        fixed: params,
        bands: kind === undefined ? {} : GOLF_CLUB_BANDS[kind],
        limits: {
          ...authoredLimits<Dimension>(GOLF_CLUB_UNITS, {
            length: "The club reaches from the ground to the hands.",
            hoselLength: "The hosel holds the shaft.",
            headWidth: "The head reaches from heel to toe.",
            headDepth: "The head has a back behind its face.",
            headHeight: "The head stands on its sole.",
            shaftDiameter: "The shaft has a thickness.",
            gripLength: "The hands lie along the grip.",
            gripDiameter: "The hands close round the grip.",
            mass: "The club has a weight.",
          }),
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
          faceRise: projected("headHeight", "loftRest"),
          faceRun: projected("headHeight", "loft"),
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
        constraints:
          back === "upright"
            ? [
                {
                  terms: { headDepth: 1, setback: -1 },
                  minimum: 0,
                  reason: "The face leans back over its own head.",
                },
              ]
            : [],
      },
      kind === undefined ? GOLF_CLUB_SHAFT : GOLF_CLUB_REFERENCE[kind],
    ),
    {
      ...params,
      back,
      colors: { ...SPORT_COLORS.golfClub, ...(head && { head: head.color }), ...params.colors },
    },
  );
}

type Dimension = AutoMovieArchetypeGolfClub.Dimension;
