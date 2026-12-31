import { AutoMovieArchetypeBall, AutoMovieArchetypeCoin, AutoMovieArchetypeDiscus, AutoMovieArchetypeProjectile, AutoMovieArchetypeVase } from "@automovie/archetypes";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration, IAutoMoviePartModel, IAutoMovieStagingAttitudeKeyed, IAutoMovieStagingBody } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { leaning } from "../../../internal/statement/leaning";
import { here } from "../../../internal/test/here";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { movedCase } from "./movedCase";
import { partModel } from "./partModel";
import { thingMoves } from "./thingMoves";

/**
 * Things fly, spin, roll, slide, flutter and break without a hand on them.
 *
 * A throw is the parabola of its first speed, stated as a way. Everything after it, such as a
 * bounce or an arrow that sticks, is a further mark. Metres, degrees and seconds are chosen.
 */
export function flungCases(): readonly IStagedCase[] {
  return [...Object.entries(FLIGHTS).map(([name, row]) => movedCase(`flung-${name}`, [row])), breaks()];
}

function make(declaration: () => IAutoMovieModelDeclaration | IAutoMoviePartModel, y: number): movedCase.IRow["make"] {
  return () => placeModel({ declaration: declaration(), at: { x: 0, y, z: 0 } });
}

/** The two ends and their velocities give the whole parabola. */
function thrown({ ahead, up, seconds, from = {} }: { readonly ahead: number; readonly up: number; readonly seconds: number; readonly from?: { readonly at?: number; readonly y?: number; readonly z?: number } }): readonly thingMoves.IMark[] {
  return [0, seconds].map((second) => ({
    at: (from.at ?? 0) + second,
    y: (from.y ?? 0) + up * second - STAGE_GRAVITY * second * second / 2,
    z: (from.z ?? 0) + ahead * second,
    velocity: { x: 0, y: up - STAGE_GRAVITY * second, z: ahead },
  }));
}

/** The Hermite bounds in flungCases.test.ts give the span counts for each signed arc. */
function spinning(seconds: number, divisions: number, turn: (share: number) => Omit<IAutoMovieStagingAttitudeKeyed.IKey, "at">): IAutoMovieStagingAttitudeKeyed {
  return {
    type: "keyed",
    keys: Array.from({ length: divisions + 1 }, (_, index) => {
      // The final key must coincide exactly with the last position mark.
      const share = index / divisions;
      return { at: at(STAGE_START.id, seconds * share), ...turn(share) };
    }),
  };
}

/** Radius of a basketball, metres. */
const BALL: number = 0.12;

const arrow = () => partModel("arrow", AutoMovieArchetypeProjectile.part({ kind: "arrow", model: "westminster", length: 0.78, pinch: 0.04 }));
const coin = () => partModel("coin", AutoMovieArchetypeCoin.part());
const ball = () => partModel("ball", AutoMovieArchetypeBall.part({ kind: "basketball" }));
const puck = () => partModel("puck", AutoMovieArchetypeBall.part({ kind: "puck" }));
const vase = () => partModel("vase", AutoMovieArchetypeVase.part({ diameter: 0.155, height: 0.3, kg: 1.2 }));
const discus = () => partModel("discus", AutoMovieArchetypeDiscus.part({ kind: "women", diameter: 0.181, thickness: 0.038, flat: 0.052, rim: 0.0125 }));

const FLIGHTS: Readonly<Record<string, movedCase.IRow>> = {
  // The shaft of an arrow runs along +Y of its model, so a pitch of -90 degrees lays it ahead.
  "arrow-sticks": {
    make: make(arrow, 1.5),
    marks: [
      { at: 0, pitch: -88, velocity: { x: 0, y: 1.5, z: 45 } }, { at: 0.2, y: 0.1038, z: 9, pitch: -90.6, velocity: { x: 0, y: -0.462, z: 45 } },
      { at: 0.4, y: -0.1848, z: 18, pitch: -93, velocity: { x: 0, y: -2.424, z: 45 } }, { at: 0.42, y: -0.19, z: 18.3, pitch: -93, velocity: ORIGIN }, { at: 1.2, y: -0.19, z: 18.3, pitch: -93, velocity: ORIGIN },
    ],
  },
  "coin-flipped": {
    make: make(coin, 1), marks: thrown({ ahead: 0.1, up: 2.4, seconds: 0.49 }),
    faces: spinning(0.49, 14, (share) => ({ rotation: leaning({ pitch: 1800 * share }), rate: { ...ORIGIN, x: -1800 / 0.49 } })),
  },
  // It settles in ever flatter and faster rounds.
  "coin-spins-down": {
    make: make(coin, 0.012),
    marks: Array.from({ length: 49 }, (_, index) => { const share: number = index / 48; return { at: 3 * share, y: -0.011 * share * share, yaw: 90 * index, roll: 90 * share * share }; }),
  },
  "ball-bounces": {
    make: make(ball, 1.4),
    marks: [...thrown({ ahead: 1.2, up: 0, seconds: 0.534 }), ...thrown({ ahead: 1.1, up: 4, seconds: 0.815, from: { at: 0.55, y: -1.4, z: 0.65 } }), ...thrown({ ahead: 1, up: 3, seconds: 0.612, from: { at: 1.38, y: -1.4, z: 1.56 } })],
    faces: {
      type: "keyed",
      keys: [
        ...spinning(0.534, 2, (share) => ({ rotation: leaning({ pitch: 144 * share }), rate: { ...ORIGIN, x: -144 / 0.534 } })).keys,
        // Reverse through half the remaining arc at impact and settle for the next flight.
        { at: at(STAGE_START.id, 0.542), rotation: leaning({ pitch: 72 }), rate: { ...ORIGIN, x: 144 * 1.5 / 0.016 } },
        { at: at(STAGE_START.id, 0.55), rotation: leaning({}), rate: ORIGIN },
        { at: at(STAGE_START.id, 1.992), rotation: leaning({}), rate: ORIGIN },
      ],
    },
  },
  "ball-rolls-out": {
    make: make(ball, 0), marks: [{ at: 0, velocity: { ...ORIGIN, z: 1.2 } }, { at: 4, z: 2.4, velocity: ORIGIN }],
    faces: spinning(4, 19, (share) => ({
      rotation: leaning({ pitch: -AutoMovieGeometryMath.degrees(2.4 * share * (2 - share) / BALL) }),
      rate: { ...ORIGIN, x: AutoMovieGeometryMath.degrees(1.2 * (1 - share) / BALL) },
    })),
  },
  "puck-slides": { make: make(puck, 0), marks: [{ at: 0 }, { at: 1, z: 9.4, yaw: 80 }, { at: 2, z: 17, yaw: 150 }, { at: 3, z: 22.4, yaw: 200 }] },
  "vase-topples": { make: make(vase, 0.8), marks: [{ at: 0, pitch: 0 }, { at: 0.4, z: 0.02, pitch: -20 }, { at: 0.65, y: -0.02, z: 0.1, pitch: -70 }, { at: 0.95, y: -0.55, z: 0.3, pitch: -140 }, { at: 1.02, y: -0.72, z: 0.35, pitch: -160 }] },
  "discus-flies": {
    make: make(discus, 1.7), marks: thrown({ ahead: 18, up: 9, seconds: 2 }),
    faces: spinning(2, 25, (share) => ({ rotation: leaning({ yaw: 3200 * share, pitch: 12 }), rate: { ...ORIGIN, y: 1600 } })),
  },
  // Something light sinks to and fro and tips with each turn.
  "coin-sinks-in-water": { make: make(coin, 1), marks: Array.from({ length: 17 }, (_, index) => ({ at: index / 4, x: 0.05 * AutoMovieGeometryMath.sin((Math.PI * index) / 4), y: -0.06 * index, roll: 25 * AutoMovieGeometryMath.cos((Math.PI * index) / 4) })) },
};

/** A block falls, and at the ground four ready pieces take its place and go on their own ways. */
function breaks(): IStagedCase {
  const half: number = 0.15, drop: number = 1.2, falls: number = Math.sqrt((2 * drop) / STAGE_GRAVITY);
  const block: IAutoMovieStagingBody = placeBox({ id: "block", half: { x: half, y: half, z: half }, mass: 8, at: { x: 0, y: half + drop, z: 0 } });
  const pieces = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], index) => {
    const { start: _, ...body } = placeBox({ id: `piece${index}`, half: { x: half / 2, y: half, z: half / 2 }, mass: 2, at: ORIGIN });
    return { body, x: x!, z: z! };
  });
  return {
    name: "flung-block-breaks",
    stage: () => ({
      seconds: 2, bodies: [GROUND, block, ...pieces.map(({ body }) => body)], declarations: [],
      statements: [
        ...thingMoves({ thing: { body: block }, marks: thrown({ ahead: 0, up: 0, seconds: falls }) }),
        { type: "replace", id: "breaks", location: here(), at: at(STAGE_START.id, falls), ends: ["block"], begins: pieces.map(({ body }) => ({ body: body.id, at: onPart("block", "middle") })) },
        ...pieces.map(({ body, x, z }, index) => ({
          type: "path" as const, id: `${body.id} goes`, location: here(), during: during(at("breaks"), at("breaks", 0.6)), pace: { type: "eased" as const },
          course: {
            type: "points" as const, frame: onPart(body.id), in: { type: "world" as const }, attitude: { type: "free" as const },
            points: [{ place: { x: 0, y: half, z: 0 } }, { place: { x: x * 0.25, y: half * 0.7, z: z * 0.25 } }, { place: { x: x * (0.4 + 0.05 * index), y: half / 2, z: z * 0.4 } }],
          },
        })),
      ],
    }),
  };
}
