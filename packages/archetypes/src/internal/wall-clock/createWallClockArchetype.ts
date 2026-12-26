import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWallClock } from "../../models/props/household/AutoMovieArchetypeWallClock";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { geared } from "../rig-ties/geared";
import { WALL_CLOCK_COLORS } from "./WALL_CLOCK_COLORS";
import { WALL_CLOCK_LAWS } from "./WALL_CLOCK_LAWS";
import { WALL_CLOCK_UNITS } from "./WALL_CLOCK_UNITS";

type Dimension = AutoMovieArchetypeWallClock.Dimension;

/** Turns a round part's own `+Y` to `+Z`. */
const FORWARD = { x: 90 } as const;

/** The hands from the dial outward, by how many hands lie under each. */
const HANDS = [
  { id: "hour", under: 0 },
  { id: "minute", under: 1 },
  { id: "second", under: 2 },
] as const;
const POINTERS: readonly string[] = HANDS.map(({ id }) => `${id}Pointer`);

/** The hours of the dial, each a twelfth of a turn on from the last. */
const HOURS: readonly number[] = Array.from({ length: 12 }, (_, k) => k + 1);

/** A ringed case with a dial, twelve marks and three hands on one arbor. */
export function createWallClockArchetype(
  params: AutoMovieArchetypeWallClock.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWallClock.Affordance, Dimension> {
  const { location, id, colors, ...fixed } = params;
  const painted = { ...WALL_CLOCK_COLORS, ...colors };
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
      laws: WALL_CLOCK_LAWS,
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
        ...authoredLimits<Dimension>(WALL_CLOCK_UNITS, {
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
      roundPart<Dimension>("case", radius, depth, painted.case, inner),
      roundPart<Dimension>("dial", inner, dial, painted.dial),
      roundPart<Dimension>(
        "arbor",
        scaled(0.5, quantity<Dimension>("arborDiameter")),
        sum(scaled(3, handGap), scaled(3, handThickness)),
        painted.arbor,
      ),
      ...HOURS.map((hour) =>
        boxPart<Dimension>(
          `mark${hour}`,
          quantity<Dimension>("markWidth"),
          quantity<Dimension>("markLength"),
          handThickness,
          painted.marks,
        ),
      ),
      ...HANDS.map(({ id: hand }) =>
        boxPart<Dimension>(
          `${hand}Pointer`,
          quantity<Dimension>(`${hand}Width`),
          quantity<Dimension>(`${hand}Length`),
          handThickness,
          painted[hand],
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
    // Each hand starts on the arbor's axis.
    fits: [
      {
        parts: ["arbor", ...POINTERS],
        depth: scaled(0.5, quantity<Dimension>("arborDiameter")),
      },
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
        kind: "hinge",
        endless: true,
        at: clockwise,
        carries: ["secondPointer"],
      },
      {
        id: "minuteHand",
        kind: "hinge",
        endless: true,
        at: clockwise,
        carries: ["minutePointer"],
      },
      {
        id: "hourHand",
        kind: "hinge",
        endless: true,
        at: clockwise,
        carries: ["hourPointer"],
      },
    ],
    rig: {
      couplings: [
        geared<Dimension>("minuteHand", "secondHand", 1 / 60),
        geared<Dimension>("hourHand", "secondHand", 1 / 720),
      ],
    },
    sites: touching([
      {
        id: "wall",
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
