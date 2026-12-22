import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { declareFlute } from "./declareFlute";
import { declareSaxophone } from "./declareSaxophone";
import { declareTrumpet } from "./declareTrumpet";
import { WIND_UNITS } from "./WIND_UNITS";

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

/** A flute, saxophone or trumpet. */
export function createWindInstrumentArchetype(
  params: AutoMovieArchetypeWindInstrument.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindInstrument.Affordance,
  Dimension
> {
  const draw = authoredKindDraw<Dimension, AutoMovieArchetypeWindInstrument.Kind>(
    "windInstrument",
    WIND_UNITS,
    {
      flute: ["length", "diameter", "keyDiameter", "mass"],
      saxophone: ["bodyLength", "bodyDiameter", "neckDiameter", "neckLength", "bellDiameter", "bellLength", "keyDiameter", "mass"],
      trumpet: ["length", "tubeDiameter", "bellDiameter", "bellLength", "valveDiameter", "valveHeight", "valveSpacing", "valveTravel", "mass"],
    },
    params.kind,
    params,
    seed,
    params.kind === "saxophone"
      ? [
          { terms: { bodyDiameter: 1, neckDiameter: -1 }, minimum: 0, reason: "The body widens from the neck." },
          { terms: { bodyLength: 1, bellLength: -1 }, minimum: 0, reason: "The bell rises beside a longer body." },
        ]
      : params.kind === "trumpet"
        ? [
            { terms: { valveSpacing: 1, valveDiameter: -1 }, minimum: 0, reason: "Neighbouring valves do not overlap." },
            { terms: { length: 1, bellLength: -1, valveSpacing: -3 }, minimum: 0, reason: "The valves fit behind the bell." },
          ]
        : [],
  );
  if (params.kind === "flute") return declareFlute(params, draw);
  if (params.kind === "saxophone") return declareSaxophone(params, draw);
  return declareTrumpet(params, draw);
}
