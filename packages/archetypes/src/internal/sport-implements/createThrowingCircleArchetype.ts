import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { withReference } from "../authored-measures/withReference";
import { THROWING_CIRCLE_BANDS } from "./THROWING_CIRCLE_BANDS";
import { THROWING_CIRCLE_EVENTS } from "./THROWING_CIRCLE_EVENTS";
import { THROWING_CIRCLE_REFERENCE } from "./THROWING_CIRCLE_REFERENCE";
import { THROWING_CIRCLE_UNITS } from "./THROWING_CIRCLE_UNITS";
import { declareThrowingCircle } from "./declareThrowingCircle";
import { throwingSector } from "./throwingSector";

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
      laws: throwingSector(runway, stopBoard),
      choices: {
        parts: foreignSizes<Dimension>(THROWING_CIRCLE_UNITS, [
          ...(Object.keys(reference) as Dimension[]),
          "mass",
          "lineHeight",
          "halfSector",
          ...(runway
            ? (["length", "halfWidth", "arcEnd", "arcReach"] as const)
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

type Dimension = AutoMovieArchetypeThrowingCircle.Dimension;
