import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { projected } from "../authored-measures/projected";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { THROWING_CIRCLE_BANDS } from "./THROWING_CIRCLE_BANDS";
import { THROWING_CIRCLE_EVENTS } from "./THROWING_CIRCLE_EVENTS";
import { THROWING_CIRCLE_REFERENCE } from "./THROWING_CIRCLE_REFERENCE";
import { THROWING_CIRCLE_UNITS } from "./THROWING_CIRCLE_UNITS";
import { declareThrowingCircle } from "./declareThrowingCircle";

type Dimension = AutoMovieArchetypeThrowingCircle.Dimension;

/** Authored room between a circle, or its stop board, and the sector's lines, metres. */
const SECTOR_ROOM: number = 0.13;

/**
 * Declare a throwing place: a circle with or without a stop board, or a runway with
 * its arc. An event says which it is and what its rule allows.
 */
export function createThrowingCircleArchetype(
  params: AutoMovieArchetypeThrowingCircle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeThrowingCircle.Affordance,
  Dimension
> {
  const { event, id, location, colors, runway: runs, stopBoard: stops, ...fixed } = params;
  const place = event === undefined ? undefined : THROWING_CIRCLE_EVENTS[event];
  const runway: boolean = runs ?? place?.runway ?? false;
  const stopBoard: boolean = !runway && (stops ?? place?.stopBoard ?? false);
  const { lines, circle, stopBoard: board, runway: track } = THROWING_CIRCLE_REFERENCE;
  const reference: Readonly<Partial<Record<Dimension, number>>> = {
    ...lines,
    ...(runway ? track : circle),
    ...(stopBoard ? board : {}),
  };
  const radius = scaled(0.5, quantity<Dimension>("diameter"));
  return declareThrowingCircle(
    withReference<Dimension>({
      family: "throwingCircle",
      units: THROWING_CIRCLE_UNITS,
      seed,
      fixed,
      bands: event === undefined ? undefined : THROWING_CIRCLE_BANDS[event],
      limits: authoredLimits<Dimension>(THROWING_CIRCLE_UNITS, {
        mass: "Weigh the complete assembly in kilograms.",
        lineHeight: "The thrower stands above the floor the place is laid on.",
        ...(runway
          ? { length: "The runway reaches back from its arc." }
          : {
              diameter: "The thrower turns inside the rim.",
              sectorNear: "The sector's lines begin outside the circle.",
            }),
      }),
      laws: {
        halfSector: scaled(0.5, quantity<Dimension>("sector")),
        ...(runway
          ? {
              arcDiameter: scaled(2, quantity<Dimension>("radius")),
              arcEnd: difference(90, quantity<Dimension>("halfSector")),
              arcSpan: projected("arcDiameter", "arcEnd"),
              arcReach: projected("radius", "halfSector"),
            }
          : {
              sectorNear: sum(
                stopBoard ? sum(radius, quantity<Dimension>("stopWidth")) : radius,
                SECTOR_ROOM,
              ),
            }),
        ...(stopBoard
          ? {
              // The board's arc ends this far round from the circle's left and right.
              stopEnd: difference(90, scaled(0.5, quantity<Dimension>("stopSpan"))),
              stopChord: projected("diameter", "stopEnd"),
            }
          : {}),
      },
      constraints: [
        ...(runway
          ? [
              {
                terms: { width: 1, arcSpan: -1 },
                minimum: -0.01,
                maximum: 0.01,
                reason: "The sector's lines pass from the arc's centre through its ends.",
              },
            ]
          : []),
        ...(stopBoard
          ? [
              {
                terms: { stopHeight: 1, sunk: -1 },
                minimum: 0,
                reason: "The stop board stands on the rim.",
              },
              {
                terms: { stopWidth: 1, rim: -1 },
                minimum: 0,
                reason: "The stop board reaches the ground outside the rim.",
              },
            ]
          : []),
      ],
      choices: {
        parts: foreignSizes<Dimension>(THROWING_CIRCLE_UNITS, [
          ...(Object.keys(reference) as Dimension[]),
          "mass",
          "lineHeight",
          "halfSector",
          ...(runway
            ? (["length", "arcDiameter", "arcEnd", "arcSpan", "arcReach"] as const)
            : (["diameter", "sectorNear"] as const)),
          ...(stopBoard ? (["stopEnd", "stopChord"] as const) : []),
        ]),
      },
    }, reference),
    {
      id,
      location,
      colors,
      runway,
      stopBoard,
      name: `${event === undefined ? "" : `${event} `}throwing ${runway ? "runway" : "circle"}`,
    },
  );
}
