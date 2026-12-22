import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { declareFlute } from "./declareFlute";
import { declareSaxophone } from "./declareSaxophone";
import { declareTrumpet } from "./declareTrumpet";
import { WIND_UNITS } from "./WIND_UNITS";

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

const KINDS = {
  flute: ["length", "diameter", "keyDiameter", "mass"],
  saxophone: [
    "bodyLength",
    "bodyDiameter",
    "neckDiameter",
    "neckLength",
    "bellDiameter",
    "bellLength",
    "keyDiameter",
    "mass",
  ],
  trumpet: [
    "length",
    "tubeDiameter",
    "bellDiameter",
    "bellLength",
    "valveDiameter",
    "valveHeight",
    "valveSpacing",
    "valveTravel",
    "mass",
  ],
} as const satisfies Readonly<
  Record<AutoMovieArchetypeWindInstrument.Kind, readonly Dimension[]>
>;

/** A flute, saxophone or trumpet. */
export function createWindInstrumentArchetype(
  params: AutoMovieArchetypeWindInstrument.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindInstrument.Affordance,
  Dimension
> {
  const draw = authoredKindDraw<
    Dimension,
    AutoMovieArchetypeWindInstrument.Kind
  >("windInstrument", WIND_UNITS, KINDS, params.kind, params, seed, [
    {
      terms: { diameter: 1, keyDiameter: -1 },
      minimum: 0,
      reason: "Each key is no wider than the tube it covers.",
    },
    {
      terms: { length: 0.07, keyDiameter: -1 },
      minimum: 0,
      reason: "Neighbouring keys of the flute do not overlap.",
    },
    {
      terms: { bodyDiameter: 1, neckDiameter: -1 },
      minimum: 0,
      reason: "The body widens from the neck.",
    },
    {
      terms: { bellDiameter: 1, bodyDiameter: -1 },
      minimum: 0,
      reason: "The bell is wider than the body.",
    },
    {
      terms: { bodyLength: 0.52, bellLength: -1, keyDiameter: -0.5 },
      minimum: 0,
      reason: "The keys lie above the bell.",
    },
    {
      terms: { bodyLength: 0.07, keyDiameter: -1 },
      minimum: 0,
      reason: "Neighbouring keys of the saxophone do not overlap.",
    },
    {
      terms: { neckLength: 0.3, neckDiameter: -0.5 },
      minimum: 0,
      reason: "The neck bends wider than its own radius.",
    },
    {
      terms: { valveSpacing: 1, valveDiameter: -1.04 },
      minimum: 0,
      reason: "Neighbouring valves do not overlap.",
    },
    {
      terms: {
        length: 0.5,
        bellLength: -1,
        valveSpacing: -1,
        valveDiameter: -0.5,
      },
      minimum: 0,
      reason: "The valves fit behind the bell.",
    },
    {
      terms: { valveHeight: 1, valveTravel: -2 },
      minimum: 0,
      reason: "A pressed piston stays guided in its casing.",
    },
    {
      terms: { valveHeight: 0.5, tubeDiameter: -2.5 },
      minimum: 0,
      reason: "The tubes meet the valves between their caps.",
    },
    {
      terms: { length: 0.3, tubeDiameter: -7.5 },
      minimum: 0,
      reason: "The bell's rear bend stays ahead of the mouthpiece.",
    },
    {
      terms: { valveDiameter: 1, tubeDiameter: 0.5, bellDiameter: -0.13 },
      minimum: 0,
      reason: "The tuning slide runs clear of the bell.",
    },
  ]);
  if (params.kind === "flute") return declareFlute(params, draw);
  if (params.kind === "saxophone") return declareSaxophone(params, draw);
  return declareTrumpet(params, draw);
}
