import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieRigAxis, IAutoMovieStaging, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";

const OPEN = { type: "open" } as const;

/** How two things travel side by side, and where they touch from their first joint. */
interface ITravel {
  readonly name: string;
  readonly motion: IAutoMovieRigAxis["motion"];
  readonly direction: IAutoMovieVector3;
  /** Metres or degrees after one second. */
  readonly far: number;
  /** The rates that the first and the last key state, or `null` where they state none and so stand. */
  readonly rates: readonly [begin: number, end: number] | null;
  readonly touch: IAutoMovieVector3;
}

const SLIDE = { motion: "slide", direction: { x: 1, y: 0, z: 0 }, far: 0.5, touch: TRIAL_ORIGIN.position } as const;
const TABLE = { motion: "turn", direction: { x: 0, y: 1, z: 0 }, far: 60, touch: { x: 0, y: 0, z: 0.4 } } as const;
const TRAVELS: readonly ITravel[] = [
  { ...SLIDE, name: "two slides at one speed", rates: [0.5, 0.5] },
  { ...SLIDE, name: "two slides that gain speed", rates: [0.2, 0.8] },
  { ...TABLE, name: "two turntables at one speed", rates: [60, 60] },
  { ...TABLE, name: "two turntables from rest to rest", rates: null },
];

/** The cubic with the values 0 and `far` and the stated rates at 0 and 1 s. */
const wayOf = ({ far, rates }: Pick<ITravel, "far" | "rates">, second: number): number => {
  const [begin, end] = rates ?? [0, 0];
  return second * (begin + second * (3 * far - 2 * begin - end + second * (begin + end - 2 * far)));
};

/** A thing whose first joint travels. The second one, where there is one, lets a point down on it. */
const mover = (id: string, { motion, direction, touch }: ITravel, high: number | null): IAutoMovieRig => ({
  type: "rig", id,
  materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
  links: ["mount", "carrier", ...(high === null ? [] : ["pin"])].map((link) => ({ id: link, mass: null, solids: [] })),
  joints: [
    { id: "travel", parent: "mount", child: "carrier", frame: TRIAL_ORIGIN, motion: { type: "axes", axes: [{ id: "along", motion, direction, range: null, rest: 0 }] } },
    ...(high === null ? [] : [{
      id: "dip", parent: "carrier", child: "pin", frame: { ...TRIAL_ORIGIN, position: touch },
      motion: { type: "axes" as const, axes: [{ id: "up", motion: "slide" as const, direction: { x: 0, y: 1, z: 0 }, range: { least: -0.1, most: 0.2 }, rest: high }] },
    }]),
  ],
  sites: [{
    id: "point", material: "surface", surface: { type: "point" },
    on: { type: "link", id: high === null ? "carrier" : "pin", frame: high === null ? { ...TRIAL_ORIGIN, position: touch } : TRIAL_ORIGIN },
  }],
});

/** What the contact is besides its two points. */
interface IAsked {
  readonly title: string;
  /** Seconds within the contact at which something else is wanted. */
  readonly inner: readonly number[];
  /** Whether the point is on its way to the contact from the first second on. */
  readonly comes: boolean;
  /** Whether the thing under the point sinks within the contact and rises again. */
  readonly sinks: boolean;
}

const ASKED: readonly IAsked[] = [
  { title: "nothing else", inner: [], comes: false, sinks: false },
  { title: "a wish within", inner: [0.4], comes: false, sinks: false },
  { title: "a stated approach", inner: [], comes: true, sinks: false },
  { title: "a surface that sinks", inner: [], comes: false, sinks: true },
  { title: "a stated approach to a surface that sinks", inner: [], comes: true, sinks: true },
];

/** Both things travel by the same two keys, and the point of the one stands on the other for a while. */
const stage = (travel: ITravel, { inner, comes, sinks }: IAsked): IAutoMovieStaging => {
  const row = (body: string): IAutoMovieStagingStatement => ({
    type: "keys", id: `${body}Goes`, body, rank: 0, pace: { type: "keyed" },
    keys: ["begin", "end"].map((at, index) => ({
      at: atMoment(at), values: [{ of: "travel", value: index * travel.far, ...(travel.rates === null ? {} : { rate: travel.rates[index]! }) }],
    })),
  });
  return {
    ...TRIAL_SETTING, id: "together", end: atMoment("end"),
    bodies: [placeBody("arm", mover("arm", travel, 0.1), {}, true), placeBody("board", mover("board", travel, sinks ? 0 : null), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("down", 0.3), momentAt("up", 0.55), momentAt("end", 1),
      ...inner.map((second, index) => momentAt(`look${index}`, second)),
      row("arm"), row("board"),
      {
        type: "relation", id: "touches", meet: "frames", during: spanOf(atMoment("down"), atMoment("up")),
        a: onBody("board", "point"), b: onBody("arm", "point"), hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN },
        ...(comes ? { begin: { over: 0, approach: { from: atMoment("begin") } } } : {}),
      },
      ...(sinks ? [momentAt("low", 0.3125), momentAt("lifts", 0.5375), {
        type: "keys" as const, id: "boardSinks", body: "board", rank: 0, pace: { type: "keyed" as const },
        keys: [["down", 0], ["low", -0.01], ["lifts", -0.01], ["up", 0]].map(([at, value]) => ({
          at: atMoment(String(at)), values: [{ of: "dip", value: Number(value), rate: 0 }],
        })),
      }] : []),
      // Something else is wanted within the contact, which cuts its time once more.
      ...inner.map((_, index): IAutoMovieStagingStatement => ({
        type: "goal", id: `low${index}`, when: { type: "moment", at: atMoment(`look${index}`) },
        aim: { type: "measure", measure: { type: "coordinate", coordinate: { body: "arm", of: "dip", axis: "up" } }, within: { least: -0.1, most: 0.05 } },
      })),
    ],
  };
};

const LEGS = [
  { far: 20, rates: [20, 20], stands: true },
  { far: -20, rates: [-20, -20], stands: false },
  { far: -20, rates: null, stands: false },
  { far: 20, rates: [5, 35], stands: true },
] as const;

/** Four legs of 1 m on one trunk. Each swings by its keys, and two of them stand on the ground for a while. */
const walker = (): IAutoMovieStaging => {
  const rig: IAutoMovieRig = {
    type: "rig", id: "walker",
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: ["trunk", ...LEGS.flatMap((_, leg) => [`thigh${leg}`, `foot${leg}`])].map((id) => ({ id, mass: null, solids: [] })),
    joints: LEGS.flatMap((_, leg) => [{
      id: `hip${leg}`, parent: "trunk", child: `thigh${leg}`,
      frame: { ...TRIAL_ORIGIN, position: { x: leg < 2 ? 0.4 : -0.4, y: 1, z: leg % 2 ? 0.2 : -0.2 } },
      motion: { type: "axes" as const, axes: [{ id: "swing", motion: "turn" as const, direction: { x: 0, y: 0, z: 1 }, range: { least: -60, most: 60 }, rest: 0 }] },
    }, {
      id: `knee${leg}`, parent: `thigh${leg}`, child: `foot${leg}`, frame: { ...TRIAL_ORIGIN, position: { x: 0, y: -1, z: 0 } },
      motion: { type: "axes" as const, axes: [{ id: "down", motion: "slide" as const, direction: { x: 0, y: -1, z: 0 }, range: { least: -0.3, most: 0.3 }, rest: -0.1 }] },
    }]),
    sites: LEGS.map((_, leg) => ({
      id: `sole${leg}`, material: "surface", surface: { type: "point" as const }, on: { type: "link" as const, id: `foot${leg}`, frame: TRIAL_ORIGIN },
    })),
  };
  return {
    ...TRIAL_SETTING, id: "strides", end: atMoment("end"), bodies: [placeBody("walker", rig, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("down", 0.3), momentAt("up", 0.55), momentAt("end", 1),
      ...LEGS.flatMap(({ far, rates, stands }, leg): readonly IAutoMovieStagingStatement[] => [
        {
          type: "keys", id: `swings${leg}`, body: "walker", rank: 0, pace: { type: "keyed" },
          keys: ["begin", "end"].map((at, index) => ({
            at: atMoment(at), values: [{ of: `hip${leg}`, value: index * far, ...(rates === null ? {} : { rate: rates[index]! }) }],
          })),
        },
        ...(stands ? [{
          type: "relation" as const, id: `stands${leg}`, meet: "frames" as const, during: spanOf(atMoment("down"), atMoment("up")),
          a: TRIAL_WORLD, b: onBody("walker", `sole${leg}`), hold: { x: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
        }] : []),
      ]),
    ],
  };
};

describe("A coordinate between two of its keys", (): void => {
  test("keeps to its way at every hip of a body with four legs, of which two stand meanwhile", (): void => {
    const { movement, detail } = playRounds(walker());
    const { coordinates, still } = movement.pieces[0]!;
    const at = (coordinate: number, second: number): number => {
      const curve = coordinates[coordinate]!;
      return curve === null ? still[coordinate]! : evaluateStagedCurve(curve, second)[0]!;
    };
    const misses: (readonly [leg: number, second: number, off: number])[] = [];
    for (const [leg, { far, rates, stands }] of LEGS.entries())
      for (const second of [0.1, 0.29, 0.3, 0.35, 0.42, 0.5, 0.55, 0.7, 0.9]) {
        const off: number = at(2 * leg, second) - wayOf({ far, rates }, second);
        if (Math.abs(off) > 1e-9 * Math.abs(far)) misses.push([leg, second, off]);
        if (!stands || second < 0.3 || second > 0.55) continue;
        // The hip is 1 m above the ground, so a leg that leans has to be longer by its slant.
        const above: number = 1 - (1 + at(2 * leg + 1, second)) * AutoMovieGeometryMath.cos(at(2 * leg, second) * Math.PI / 180);
        if (Math.abs(above) > TRIAL_SETTING.tolerance.distance) misses.push([leg, second, above]);
      }
    assert.deepEqual(misses, [], detail);
  });

  for (const travel of TRAVELS)
    for (const asked of ASKED)
      test(`keeps to its way through a contact that asks nothing of it, ${travel.name}, ${asked.title}`, (): void => {
        const { timed, movement, detail } = playRounds(stage(travel, asked));
        const misses: (readonly [body: string, second: number, off: number])[] = [];
        for (const { body, coordinates, still } of movement.pieces)
          for (const second of [0.1, 0.29, 0.3, 0.35, 0.42, 0.5, 0.55, 0.7, 0.9]) {
            const curve = coordinates[0]!;
            const off: number = (curve === null ? still[0]! : evaluateStagedCurve(curve, second)[0]!) - wayOf(travel, second);
            if (Math.abs(off) > 1e-9 * travel.far) misses.push([timed.staging.bodies[body]!.id, second, off]);
          }
        // The horizontal travel is identical. The pin's vertical slide
        // must meet the board, even during its descent and recovery.
        const height = (body: number, second: number): number => {
          const piece = movement.pieces.find((one) => one.body === body &&
            one.interval.start <= second && second <= one.interval.end)!;
          const dip = piece.coordinates[1];
          return dip ? evaluateStagedCurve(dip, second)[0]! : piece.still[1] ?? 0;
        };
        for (const second of [0.3, 0.30625, 0.3125, 0.35, 0.4, 0.42, 0.5, 0.5375, 0.54375, 0.55]) {
          const board = height(1, second);
          const gap = height(0, second) - board;
          if (Math.abs(gap) > TRIAL_SETTING.tolerance.distance) misses.push(["touches", second, gap]);
          const expected = !asked.sinks || second === 0.3 || second === 0.55
            ? 0 : second < 0.3125 || second > 0.5375 ? -0.005 : -0.01;
          if (Math.abs(board - expected) > TRIAL_SETTING.tolerance.distance) misses.push(["board", second, board - expected]);
        }
        assert.deepEqual(misses, [], detail);
      });
});
