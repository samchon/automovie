import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWallClock } from "../../models/props/household/AutoMovieArchetypeWallClock";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { WALL_CLOCK_LAWS } from "./WALL_CLOCK_LAWS";
import { WALL_CLOCK_UNITS } from "./WALL_CLOCK_UNITS";

type Dimension = AutoMovieArchetypeWallClock.Dimension;

/** Turns a round part's own `+Y` to `+Z`. */
const FORWARD = { x: 90 } as const;

/** The hands from the dial outward, by how many hands lie under each. */
const HANDS = [
  { id: "hour", under: 0, color: "#1d1f22" },
  { id: "minute", under: 1, color: "#1d1f22" },
  { id: "second", under: 2, color: "#b3261e" },
] as const;
const POINTERS: readonly string[] = HANDS.map(({ id }) => `${id}Pointer`);

/** The hours of the dial, each a twelfth of a turn on from the last. */
const HOURS: readonly number[] = Array.from({ length: 12 }, (_, k) => k + 1);

/** A ringed case with a dial, twelve marks and three hands on one arbor. */
export function createWallClockArchetype(
  params: AutoMovieArchetypeWallClock.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWallClock.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const diameter = quantity<Dimension>("diameter");
  const depth = quantity<Dimension>("depth");
  const handThickness = quantity<Dimension>("handThickness");
  const handGap = quantity<Dimension>("handGap");
  const radius = scaled<Dimension>(0.5, diameter);
  const inner = difference<Dimension>(radius, quantity<Dimension>("rim"));
  const dial = quantity<Dimension>("dialHeight");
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
      laws: openLaws<Dimension>(fixed, WALL_CLOCK_LAWS),
      limits: {
        ...authoredLimits<Dimension>(WALL_CLOCK_UNITS, {
          diameter: "The dial is round.",
          depth: "The case holds the movement.",
          rim: "The case rings the dial.",
          hourLength: "The hand points at an hour.",
          minuteLength: "The hand points at a minute.",
          secondLength: "The hand points at a second.",
          handThickness: "A hand is a thin plate.",
          mass: "The clock weighs something.",
        }),
        ...statedLimits<Dimension>(fixed, WALL_CLOCK_UNITS, {
          dialHeight: "The dial covers the movement.",
          markLength: "A mark shows an hour.",
          markWidth: "A mark shows an hour.",
          hourWidth: "The hour hand is seen from afar.",
          minuteWidth: "The minute hand is seen from afar.",
          secondWidth: "The second hand is a fine line.",
          handGap: "The hands pass each other.",
          arborDiameter: "The arbor turns the hands.",
        }),
      },
    },
    parts: [
      roundPart<Dimension>("case", radius, depth, "#2b2e33", inner),
      roundPart<Dimension>("dial", inner, dial, "#f3f1ea"),
      roundPart<Dimension>(
        "arbor",
        scaled(0.5, quantity<Dimension>("arborDiameter")),
        sum(scaled(3, handGap), scaled(3, handThickness)),
        "#1d1f22",
      ),
      ...HOURS.map((hour) =>
        boxPart<Dimension>(
          `mark${hour}`,
          quantity<Dimension>("markWidth"),
          quantity<Dimension>("markLength"),
          handThickness,
          "#1d1f22",
        ),
      ),
      ...HANDS.map(({ id: hand, color }) =>
        boxPart<Dimension>(
          `${hand}Pointer`,
          quantity<Dimension>(`${hand}Width`),
          quantity<Dimension>(`${hand}Length`),
          handThickness,
          color,
        ),
      ),
    ],
    connections: [
      placeAt<Dimension>("case", {}, undefined, FORWARD),
      placeAt<Dimension>("dial", {}, undefined, FORWARD),
      placeAt<Dimension>("arbor", { z: dial }, undefined, FORWARD),
      ...HOURS.map((hour) => ({
        parent: {
          part: null,
          offset: { z: dial },
          turn: { z: -30 * hour },
          reach: { y: inner },
        },
        child: {
          part: `mark${hour}`,
          align: { y: "max", z: "min" } as const,
        },
      })),
      ...HANDS.map(({ id: hand, under }) =>
        placeAt<Dimension>(
          `${hand}Pointer`,
          {
            z: sum<Dimension>(
              dial,
              sum(scaled(under + 1, handGap), scaled(under, handThickness)),
            ),
          },
          { y: "min", z: "min" },
        ),
      ),
    ],
    relations: [
      // The ring is round, so a hand clear of it at twelve is clear all round.
      { type: "apart", things: POINTERS, from: ["case"] },
      { type: "inside", things: ["dial", "arbor", ...POINTERS], of: "case" },
      {
        type: "apart",
        things: HOURS.map((hour) => `mark${hour}`),
        from: ["arbor"],
      },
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
    sites: touching([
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
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "plastic",
    },
  };
}
