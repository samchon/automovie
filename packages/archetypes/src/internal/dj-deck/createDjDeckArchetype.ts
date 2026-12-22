import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDjDeck } from "../../models/music/AutoMovieArchetypeDjDeck";
import { authoredDraw } from "../device-parts/authoredDraw";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";
import { DJ_UNITS } from "./DJ_UNITS";

type Dimension = AutoMovieArchetypeDjDeck.Dimension;

/** Equaliser knob travel either way, degrees; authored, not measured. */
const KNOB_TRAVEL = 135;

/**
 * A two-platter controller on height zero, its operator at `+Z`: the left
 * platter on the operator's left (`-X`), the mixer in the middle.
 */
export function createDjDeckArchetype(
  params: AutoMovieArchetypeDjDeck.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDjDeck.Affordance, Dimension> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const platterDiameter = { dimension: "platterDiameter" } as const;
  const platterHeight = { dimension: "platterHeight" } as const;
  const faderTravel = { dimension: "faderTravel" } as const;
  const knobDiameter = { dimension: "knobDiameter" } as const;
  const buttonSize = { dimension: "buttonSize" } as const;
  const buttonTravel = { dimension: "buttonTravel" } as const;
  const mass = { dimension: "mass" } as const;
  const platterX = mul(0.32, width);
  const front = mul(0.5, depth);
  const half = mul(0.5, faderTravel);
  const channelZ = mul(0.15, depth);
  const crossZ = sub(front, mul(0.12, depth));
  const sides = [
    { side: "Left", sign: -1 },
    { side: "Right", sign: 1 },
  ] as const;
  const knobs = sides.flatMap(({ side, sign }) =>
    ([
      { band: "High", row: -0.36 },
      { band: "Mid", row: -0.24 },
      { band: "Low", row: -0.12 },
    ] as const).map(({ band, row }) => ({
      id: `eq${band}${side}` as const,
      x: mul<Dimension>(sign * 0.06, width),
      z: mul<Dimension>(row, depth),
    })),
  );
  const faders = [
    { id: "channelFaderLeft", x: mul(-0.06, width), z: channelZ, sideways: false },
    { id: "channelFaderRight", x: mul(0.06, width), z: channelZ, sideways: false },
    { id: "crossfader", x: mul(0, width), z: crossZ, sideways: true },
  ] as const;
  const cues = [
    { id: "cueLeft", x: mul(-1, platterX) },
    { id: "cueRight", x: platterX },
  ] as const;
  const capHeight = mul(0.6, buttonSize);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "djDeck",
    name: "dj deck",
    draw: authoredDraw<Dimension>("djDeck", DJ_UNITS, params, seed, [
      { terms: { width: 0.36, platterDiameter: -0.5 }, minimum: 0, reason: "The platters fit beside the mixer." },
      { terms: { depth: 0.8, platterDiameter: -1 }, minimum: 0, reason: "The platters fit the console's depth." },
      { terms: { depth: 0.3, faderTravel: -0.5 }, minimum: 0, reason: "The channel faders' travel stays in front of the knobs." },
    ]),
    stands: true,
    parts: [
      boxPart("console", width, height, depth, "#1c1d21"),
      ...sides.map(({ side }) =>
        roundPart<Dimension>(`platter${side}`, mul(0.5, platterDiameter), platterHeight, "#2e3036"),
      ),
      ...knobs.map(({ id }) =>
        roundPart<Dimension>(`${id}Knob`, mul(0.5, knobDiameter), knobDiameter, "#c9ccd0"),
      ),
      ...faders.map(({ id, sideways }) =>
        boxPart<Dimension>(`${id}Cap`, sideways ? mul(0.6, buttonSize) : buttonSize, capHeight, sideways ? buttonSize : mul(0.6, buttonSize), "#c9ccd0"),
      ),
      ...cues.map(({ id }) =>
        boxPart<Dimension>(`${id}Cap`, buttonSize, mul(2, buttonTravel), buttonSize, "#e27a2c"),
      ),
    ],
    connections: [
      placeAt("console", {}, { y: "min" }),
      ...sides.map(({ side, sign }) =>
        placeAt<Dimension>(`platter${side}`, { x: mul(sign, platterX), y: height, z: mul(-0.1, depth) }, { y: "min" }),
      ),
      ...knobs.map(({ id, x, z }) =>
        placeAt<Dimension>(`${id}Knob`, { x, y: height, z }, { y: "min" }),
      ),
      ...faders.map(({ id, x, z }) =>
        placeAt<Dimension>(`${id}Cap`, { x, y: height, z }, { y: "min" }),
      ),
      ...cues.map(({ id, x }) =>
        placeAt<Dimension>(`${id}Cap`, { x, y: add(height, sub(0, buttonTravel)), z: sub(front, buttonSize) }, { y: "min" }),
      ),
    ],
    joints: [
      ...sides.map(({ side }) => ({
        id: side === "Left" ? ("leftPlatter" as const) : ("rightPlatter" as const),
        kind: "crank" as const,
        at: {
          part: `platter${side}`,
          align: { y: "max" as const },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        carries: [`platter${side}`],
        rides: null,
      })),
      ...knobs.map(({ id }) => ({
        id,
        kind: "knob" as const,
        at: {
          part: `${id}Knob`,
          align: { y: "max" as const },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: KNOB_TRAVEL,
        reverse: KNOB_TRAVEL,
        carries: [`${id}Knob`],
        rides: null,
      })),
      ...faders.map(({ id, sideways }) => ({
        id,
        kind: "slider" as const,
        at: {
          part: `${id}Cap`,
          align: { y: "max" as const },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: sideways ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: -1 },
          },
        },
        travel: half,
        reverse: half,
        carries: [`${id}Cap`],
        rides: null,
      })),
      ...cues.map(({ id }) => ({
        id,
        kind: "button" as const,
        at: {
          part: `${id}Cap`,
          align: { y: "max" as const },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: buttonTravel,
        carries: [`${id}Cap`],
        rides: null,
      })),
    ],
    sites: [],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
