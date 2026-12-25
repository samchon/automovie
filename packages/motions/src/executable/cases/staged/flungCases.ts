import { AutoMovieArchetypeBall, AutoMovieArchetypeCoin, AutoMovieArchetypeDiscus, AutoMovieArchetypeStageShaftToken, AutoMovieArchetypeVase } from "@automovie/archetypes";
import type { IAutoMovieModelDeclaration, IAutoMovieStagingBody } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { here } from "../../../internal/test/here";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { STAGE_LOCATION } from "../../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { GROUND } from "./GROUND";
import type { IStagedCase } from "./IStagedCase";
import { movedCase } from "./movedCase";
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

function make(declaration: () => IAutoMovieModelDeclaration, y: number): movedCase.IRow["make"] {
  return () => placeModel({ declaration: declaration(), at: { x: 0, y, z: 0 } });
}

/** Marks of a throw ahead, with the speeds of its first moment and turns about the level axis across it. */
function thrown({ ahead, up, seconds, spins = 0, from = {} }: { readonly ahead: number; readonly up: number; readonly seconds: number; readonly spins?: number; readonly from?: { readonly at?: number; readonly y?: number; readonly z?: number } }): readonly thingMoves.IMark[] {
  // A mark for each quarter turn at least, so that no turn between two of them is ambiguous.
  const count: number = Math.max(2, Math.ceil(Math.abs(spins) * 5));
  return Array.from({ length: count + 1 }, (_, index) => {
    const share: number = index / count, second: number = seconds * share;
    return { at: (from.at ?? 0) + second, y: (from.y ?? 0) + up * second - (STAGE_GRAVITY * second ** 2) / 2, z: (from.z ?? 0) + ahead * second, pitch: 360 * spins * share, velocity: { x: 0, y: up - STAGE_GRAVITY * second, z: ahead } };
  });
}

const arrow = () => AutoMovieArchetypeStageShaftToken.create({ location: STAGE_LOCATION, id: "arrow", kind: "arrow", model: "westminster", length: 0.78, pinch: 0.04 }, 1);
const coin = () => AutoMovieArchetypeCoin.create({ location: STAGE_LOCATION, id: "coin", ...AutoMovieArchetypeCoin.REFERENCE });
const ball = () => AutoMovieArchetypeBall.create({ location: STAGE_LOCATION, id: "ball", kind: "basketball" }, 1);
const puck = () => AutoMovieArchetypeBall.create({ location: STAGE_LOCATION, id: "puck", kind: "puck" }, 3);
const vase = () => AutoMovieArchetypeVase.create({ location: STAGE_LOCATION, id: "vase", diameter: 0.155, height: 0.3, mass: 1.2 }, 1);
const discus = () => AutoMovieArchetypeDiscus.create({ location: STAGE_LOCATION, id: "discus", kind: "women", diameter: 0.181, thickness: 0.038, flat: 0.052, rim: 0.0125, mass: 1.2, hook: 0.07, rimDensity: 4 });

const FLIGHTS: Readonly<Record<string, movedCase.IRow>> = {
  // The shaft of an arrow runs along +Y of its model, so a pitch of -90 degrees lays it ahead.
  "arrow-sticks": {
    make: make(arrow, 1.5),
    marks: [
      { at: 0, pitch: -88, velocity: { x: 0, y: 1.5, z: 45 } }, { at: 0.2, y: 0.1038, z: 9, pitch: -90.6, velocity: { x: 0, y: -0.462, z: 45 } },
      { at: 0.4, y: -0.1848, z: 18, pitch: -93, velocity: { x: 0, y: -2.424, z: 45 } }, { at: 0.42, y: -0.19, z: 18.3, pitch: -93, velocity: ORIGIN }, { at: 1.2, y: -0.19, z: 18.3, pitch: -93, velocity: ORIGIN },
    ],
  },
  "coin-flipped": { make: make(coin, 1), marks: thrown({ ahead: 0.1, up: 2.4, seconds: 0.49, spins: 5 }) },
  // It settles in ever flatter and faster rounds.
  "coin-spins-down": {
    make: make(coin, 0.012),
    marks: Array.from({ length: 49 }, (_, index) => { const share: number = index / 48; return { at: 3 * share, y: -0.011 * share ** 2, yaw: 90 * index, roll: 90 * share ** 2 }; }),
  },
  "ball-bounces": {
    make: make(ball, 1.4),
    marks: [...thrown({ ahead: 1.2, up: 0, seconds: 0.534, spins: 0.4 }), ...thrown({ ahead: 1.1, up: 4, seconds: 0.815, from: { at: 0.55, y: -1.4, z: 0.65 } }), ...thrown({ ahead: 1, up: 3, seconds: 0.612, from: { at: 1.38, y: -1.4, z: 1.56 } })],
  },
  "ball-rolls-out": { make: make(ball, 0), marks: Array.from({ length: 13 }, (_, index) => { const share: number = 1 - (1 - index / 12) ** 2; return { at: index / 3, z: 2.4 * share, pitch: -((2.4 * share) / BALL) * (180 / Math.PI) }; }) },
  "puck-slides": { make: make(puck, 0), marks: [{ at: 0 }, { at: 1, z: 9.4, yaw: 80 }, { at: 2, z: 17, yaw: 150 }, { at: 3, z: 22.4, yaw: 200 }] },
  "vase-topples": { make: make(vase, 0.8), marks: [{ at: 0, pitch: 0 }, { at: 0.4, z: 0.02, pitch: -20 }, { at: 0.65, y: -0.02, z: 0.1, pitch: -70 }, { at: 0.95, y: -0.55, z: 0.3, pitch: -140 }, { at: 1.02, y: -0.72, z: 0.35, pitch: -160 }] },
  "discus-flies": { make: make(discus, 1.7), marks: Array.from({ length: 41 }, (_, index) => { const second: number = index / 20; return { at: second, y: 9 * second - (STAGE_GRAVITY * second ** 2) / 2, z: 18 * second, yaw: 80 * index, pitch: 12 }; }) },
  // Something light sinks to and fro and tips with each turn.
  "coin-sinks-in-water": { make: make(coin, 1), marks: Array.from({ length: 17 }, (_, index) => ({ at: index / 4, x: 0.05 * Math.sin((Math.PI * index) / 4), y: -0.06 * index, roll: 25 * Math.cos((Math.PI * index) / 4) })) },
};

/** Radius of a basketball, metres. */
const BALL: number = 0.12;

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
