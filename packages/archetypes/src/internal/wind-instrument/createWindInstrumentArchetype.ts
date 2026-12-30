import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import type { IWindBuild } from "./IWindBuild";
import { WIND_BUILD } from "./WIND_BUILD";
import { WIND_COLORS } from "./WIND_COLORS";
import { WIND_UNITS } from "./WIND_UNITS";
import { declareFlute } from "./declareFlute";
import { declareSaxophone } from "./declareSaxophone";
import { declareTrumpet } from "./declareTrumpet";

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

const KINDS = {
  flute: ["length", "diameter", "keyDiameter", "keyTravel", "mass"],
  saxophone: [
    "bodyLength",
    "bodyDiameter",
    "neckDiameter",
    "neckLength",
    "bellDiameter",
    "bellLength",
    "keyDiameter",
    "keyTravel",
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
  const build: IWindBuild = {
    flute: { ...WIND_BUILD.flute, ...params.build?.flute },
    saxophone: { ...WIND_BUILD.saxophone, ...params.build?.saxophone },
    trumpet: { ...WIND_BUILD.trumpet, ...params.build?.trumpet },
  };
  const colors: AutoMovieArchetypeWindInstrument.IColors = {
    flute: { ...WIND_COLORS.flute, ...params.colors?.flute },
    saxophone: { ...WIND_COLORS.saxophone, ...params.colors?.saxophone },
    trumpet: { ...WIND_COLORS.trumpet, ...params.colors?.trumpet },
  };
  const { saxophone, trumpet } = build;
  const { leftKey1, leftKey2, leftKey3, rightKey1, rightKey2, rightKey3 } = saxophone.keys;
  const lowestLeft = smaller<never>(leftKey1, smaller<never>(leftKey2, leftKey3));
  const lowestRight = smaller<never>(rightKey1, smaller<never>(rightKey2, rightKey3));
  const bend = sum<never>(trumpet.bend, 0.5);
  const draw = authoredKindDraw<
    Dimension,
    AutoMovieArchetypeWindInstrument.Kind
  >("windInstrument", WIND_UNITS, KINDS, params.kind, params, seed, [
    {
      terms: { diameter: 1, keyDiameter: -1 },
      minimum: 0,
      reason: "The tone hole under each key lies in the tube.",
    },
    {
      terms: { bodyDiameter: 1, neckDiameter: -1 },
      minimum: 0,
      reason: "The wall is thick enough at the neck to root what stands on the body.",
    },
    {
      terms: { bellDiameter: 1, bodyDiameter: -1 },
      minimum: 0,
      reason: "The bow to the bell turns wider than the body's radius.",
    },
    {
      terms: {
        bodyLength: smaller<never>(lowestLeft, lowestRight),
        bellLength: -1,
        keyDiameter: -0.5,
      },
      minimum: 0,
      reason: "The keys lie above the bell.",
    },
    {
      terms: { keyDiameter: 0.5, keyTravel: -1 },
      minimum: 0,
      reason: "An open key still lies under the finger.",
    },
    {
      terms: { neckLength: saxophone.neck.bend, neckDiameter: -0.5 },
      minimum: 0,
      reason: "The neck bends wider than its own radius.",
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
      terms: { valveHeight: 0.5, tubeDiameter: scaled<never>(-1, bend) },
      minimum: 0,
      reason: "The tubes meet the valves between their caps.",
    },
    {
      terms: {
        length: difference<never>(0.5, trumpet.rear),
        tubeDiameter: scaled<never>(-1, sum<never>(sum<never>(trumpet.mouthpiece.length, trumpet.bend), 0.5)),
      },
      minimum: 0,
      reason: "The bell's rear bend stays ahead of the mouthpiece.",
    },
  ]);
  if (params.kind === "flute")
    return declareFlute(params, build.flute, colors.flute, draw);
  if (params.kind === "saxophone")
    return declareSaxophone(params, saxophone, colors.saxophone, draw);
  return declareTrumpet(params, trumpet, colors.trumpet, draw);
}
