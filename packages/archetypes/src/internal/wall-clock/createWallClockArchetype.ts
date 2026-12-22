import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWallClock } from "../../models/props/household/AutoMovieArchetypeWallClock";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { boxPart } from "../device-parts/boxPart";
import { difference } from "../authored-measures/difference";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { WALL_CLOCK_UNITS } from "./WALL_CLOCK_UNITS";

type Dimension = AutoMovieArchetypeWallClock.Dimension;

/** Authored height of the dial in the case, as a share of its depth. */
const DIAL: number = 0.6;

/** Authored length and width of an hour mark, as shares of the diameter. */
const MARK = { length: 0.06, width: 0.015 } as const;

/** Turns a round part's own `+Y` to `+Z`. */
const FORWARD = { x: 90 } as const;

/**
 * The hands from the dial outward: their width as an authored share of the
 * diameter and their layer above the dial, in hand thicknesses.
 */
const HANDS = [
  { id: "hour", width: 0.03, layer: 1, color: "#1d1f22" },
  { id: "minute", width: 0.02, layer: 3, color: "#1d1f22" },
  { id: "second", width: 0.006, layer: 5, color: "#b3261e" },
] as const;

/** A ringed case with a dial, twelve marks and three hands on one axle. */
export function createWallClockArchetype(
  params: AutoMovieArchetypeWallClock.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWallClock.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const diameter = { dimension: "diameter" } as const;
  const depth = { dimension: "depth" } as const;
  const rim = { dimension: "rim" } as const;
  const handThickness = { dimension: "handThickness" } as const;
  const radius = scaled<Dimension>(0.5, diameter);
  const inner = difference<Dimension>(radius, rim);
  const dial = scaled<Dimension>(DIAL, depth);
  const clockwise = {
    part: null,
    facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
  } as const;
  return {
    type: "model",
    location,
    id: id ?? "wallClock",
    name: "wall clock",
    draw: {
      family: "wallClock",
      units: WALL_CLOCK_UNITS,
      seed,
      fixed,
      limits: authoredLimits(WALL_CLOCK_UNITS, {
        diameter: "The dial is round.",
        depth: "The case holds the movement.",
        rim: "The case rings the dial.",
        hourLength: "The hand points at an hour.",
        minuteLength: "The hand points at a minute.",
        secondLength: "The hand points at a second.",
        handThickness: "A hand is a thin plate.",
        mass: "The clock weighs something.",
      }),
      constraints: [
        {
          terms: { diameter: 0.5, rim: -1, hourLength: -1 },
          minimum: 0,
          reason: "The hour hand turns inside the case.",
        },
        {
          terms: { diameter: 0.5, rim: -1, minuteLength: -1 },
          minimum: 0,
          reason: "The minute hand turns inside the case.",
        },
        {
          terms: { diameter: 0.5, rim: -1, secondLength: -1 },
          minimum: 0,
          reason: "The second hand turns inside the case.",
        },
      ],
    },
    parts: [
      roundPart<Dimension>("case", radius, depth, "#2b2e33", inner),
      roundPart<Dimension>("dial", inner, dial, "#f3f1ea"),
      ...Array.from({ length: 12 }, (_, hour) =>
        boxPart<Dimension>(
          `mark${hour + 1}`,
          scaled(MARK.width, diameter),
          scaled(MARK.length, diameter),
          handThickness,
          "#1d1f22",
        ),
      ),
      ...HANDS.map(({ id: hand, width, color }) =>
        boxPart<Dimension>(
          `${hand}Pointer`,
          scaled(width, diameter),
          { dimension: `${hand}Length` },
          handThickness,
          color,
        ),
      ),
    ],
    connections: [
      placeAt<Dimension>("case", {}, undefined, FORWARD),
      placeAt<Dimension>("dial", {}, undefined, FORWARD),
      ...Array.from({ length: 12 }, (_, hour) => ({
        parent: {
          part: null,
          offset: { z: dial },
          turn: { z: -30 * (hour + 1) },
          reach: { y: inner },
        },
        child: {
          part: `mark${hour + 1}`,
          align: { y: "max", z: "min" } as const,
        },
      })),
      ...HANDS.map(({ id: hand, layer }) =>
        placeAt<Dimension>(
          `${hand}Pointer`,
          { z: sum<Dimension>(dial, scaled(layer, handThickness)) },
          { y: "min", z: "min" },
        ),
      ),
    ],
    joints: [
      {
        id: "secondHand",
        kind: "crank",
        at: clockwise,
        carries: ["secondPointer"],
      },
      {
        id: "minuteHand",
        kind: "crank",
        at: clockwise,
        carries: ["minutePointer"],
        follows: { type: "ratio", id: "secondHand", ratio: 1 / 60 },
      },
      {
        id: "hourHand",
        kind: "crank",
        at: clockwise,
        carries: ["hourPointer"],
        follows: { type: "ratio", id: "secondHand", ratio: 1 / 720 },
      },
    ],
    sites: [
      {
        id: "wall",
        kind: "surface",
        direction: "normal",
        at: {
          part: "dial",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: diameter,
        depth: diameter,
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "plastic",
    },
  };
}
