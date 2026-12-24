import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { THROWING_CIRCLE_BANDS } from "./THROWING_CIRCLE_BANDS";
import { THROWING_CIRCLE_REFERENCE } from "./THROWING_CIRCLE_REFERENCE";
import { THROWING_CIRCLE_UNITS } from "./THROWING_CIRCLE_UNITS";
import { declareThrowingCircle } from "./declareThrowingCircle";

type Dimension = AutoMovieArchetypeThrowingCircle.Dimension;
type Event = AutoMovieArchetypeThrowingCircle.Event;
type Laws = NonNullable<IAutoMovieModelOption<Dimension>["laws"]>;

/** Half the landing sector lies to either side of the throw. */
const SECTOR: Laws = {
  halfSector: scaled(0.5, quantity<Dimension>("sector")),
};

/** How far along the throw a circle's sector lines begin. */
const CIRCLE: Laws = {
  ...SECTOR,
  sectorStart: { type: "projection", length: "sectorNear", angle: "halfSector" },
};

/** What follows from the figures of each event. */
const LAWS: Readonly<Record<Event, Laws>> = {
  shot: {
    ...CIRCLE,
    // The board's arc ends this far round from the circle's left and right.
    stopEnd: difference(90, scaled(0.5, quantity<Dimension>("stopSpan"))),
    stopChord: { type: "projection", length: "diameter", angle: "stopEnd" },
  },
  hammer: CIRCLE,
  discus: CIRCLE,
  javelin: {
    ...SECTOR,
    arcDiameter: scaled(2, quantity<Dimension>("radius")),
    arcEnd: difference(90, quantity<Dimension>("halfSector")),
    arcSpan: { type: "projection", length: "arcDiameter", angle: "arcEnd" },
    arcReach: { type: "projection", length: "radius", angle: "halfSector" },
  },
};

/** Declare a field event's throwing place. */
export function createThrowingCircleArchetype(
  params: AutoMovieArchetypeThrowingCircle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeThrowingCircle.Affordance,
  Dimension
> {
  const { event, id, location, ...stated } = params;
  const option = (name: Event): IAutoMovieModelOption<Dimension> => ({
    bands: THROWING_CIRCLE_BANDS[name],
    limits: authoredLimits<Dimension>(
      THROWING_CIRCLE_UNITS,
      Object.fromEntries(
        Object.keys(THROWING_CIRCLE_REFERENCE[name]).map((key) => [
          key,
          `The place has a ${key}.`,
        ]),
      ),
    ),
    laws: LAWS[name],
  });
  return declareThrowingCircle(
    {
      family: "throwingCircle",
      units: THROWING_CIRCLE_UNITS,
      seed,
      limits: authoredLimits<Dimension>(THROWING_CIRCLE_UNITS, {
        mass: "Weigh the complete assembly in kilograms.",
        lineHeight: "The thrower stands above the floor the place is laid on.",
      }),
      fixed: { ...THROWING_CIRCLE_REFERENCE[event], ...stated },
      constraints: constraintsOf(event),
      choices: {
        event: {
          value: event,
          options: {
            shot: option("shot"),
            hammer: option("hammer"),
            discus: option("discus"),
            javelin: option("javelin"),
          },
        },
      },
    },
    { event, id, location },
  );
}

/** How an event's figures fit together. */
function constraintsOf(
  event: Event,
): readonly IAutoMovieModelConstraint<Dimension>[] {
  if (event === "javelin")
    return [
      {
        terms: { width: 1, arcSpan: -1 },
        minimum: -0.01,
        maximum: 0.01,
        reason: "The sector's lines pass from the arc's centre through its ends.",
      },
    ];
  if (event === "shot")
    return [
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
      {
        terms: { sectorStart: 1, diameter: -0.5, stopWidth: -1, line: -1 },
        minimum: 0,
        reason: "The sector's lines begin beyond the stop board.",
      },
    ];
  return [
    {
      terms: { sectorStart: 1, diameter: -0.5, rim: -1, line: -1 },
      minimum: 0,
      reason: "The sector's lines begin outside the rim.",
    },
  ];
}
