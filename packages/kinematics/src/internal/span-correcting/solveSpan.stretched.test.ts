import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { solveSpan } from "./solveSpan";

const END: number = 0.25;

/** Degrees in a second with which a swing still turns a joint below the correction. */
const SWINGS: number = 47;

/** Share of a link by which the root sinks in a squared second, and by which it slows down in a cubed one. */
const [SINKS, SLOWS] = [2.6, 1.7] as const;

// The movement below swings a standing limb through its straight pose in the middle and has it straight at both borders.
// Only the middle is solved, so the borders alone tell that nothing bends there.
for (const [name, length] of [["a leg", 0.4375], ["a boom", 3]] as const)
  test(`${name} that stands at its full length has one rate in the middle of its hold`, (): void => {
    const open = { type: "open" } as const;
    // Within half of this time the rates of the swing would turn each joint by far more than its tolerance.
    const until: number = 1;
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "stands", end: atMoment("end"),
      bodies: [placeBody("limb", createReachRig("limb", ["x", "x"], length, 0), {}, true)],
      statements: [momentAt("begin", 0), momentAt("end", until), {
        type: "relation", id: "plant", meet: "frames", during: spanOf(atMoment("begin")),
        a: offsetFrom({ type: "world" }, { x: 0, y: 0, z: 2 * length }), b: onBody("limb", "tip"),
        hold: { turnX: open, turnY: open, turnZ: open },
      }],
    });
    const base = acceptStaged(layBase(timed));
    const middle: number = until / 2;
    const coefficients: Float64Array = new Float64Array(8);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 0, middle, 0, 0, 0, SWINGS);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4, middle, 0, SWINGS, 0, 0);
    const below: IMovement = acceptStaged(playMovement(timed, {
      ...base, led: [], corrections: [], masses: [],
      stated: base.stated.map((one) => ({
        ...one, coordinates: [0, 1].map(() => ({ kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, middle, until), coefficients })),
      })),
    }));
    const interval = { start: 0, end: until };
    const work = acceptStaged(solveSpan(timed, below, {
      span: {
        interval, violated: { start: middle, end: middle }, violations: new Int32Array(0), worst: 1, seconds: Float64Array.of(middle),
        statements: Int32Array.of(timed.staging.statements.findIndex((one) => one.statement.id === "plant")),
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
      },
      between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
    }, []));
    const { pieces } = acceptStaged(playMovement(timed, { ...below, corrections: work.corrections }));
    for (const side of ["left", "right"] as const) {
      const rates: Float64Array = acceptStaged(readPose({ ...timed, pieces, bodies: [0], second: middle, side })).bodies[0]!.rates!;
      for (const rate of rates) assert.ok(Math.abs(rate) <= 1e-3, `${side}: ${[...rates]}`);
    }
  });

// A leg that starts to sink over its foot from its full length, the boom of a crane, both on their way up to it, and
// both at rest there while the movement below still has the rate of a swing.
for (const [name, length] of [["a leg", 0.4375], ["a boom", 3]] as const)
  for (const way of ["leaves", "reaches", "stays at"] as const)
    test(`${name} that ${way} its full length keeps its foot between two solves`, (): void => {
      const open = { type: "open" } as const;
      const [leaves, stays] = [way === "leaves", way === "stays at"];
      const overAt = (second: number): number => (stays ? 0 : leaves ? second : END - second);
      const highAt = (second: number): number => {
        const over: number = overAt(second);
        return length * (2 - over * over * (SINKS - SLOWS * over));
      };
      const speedAt = (second: number): number => {
        const over: number = overAt(second);
        return (leaves ? -1 : 1) * length * over * (2 * SINKS - 3 * SLOWS * over);
      };
      const swings: Float64Array = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(swings, 0, END, 0, SWINGS, 0, SWINGS);
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "stretched", end: atMoment("end"),
        bodies: [placeBody("limb", createReachRig("limb", ["x", "x"], length, 0), {}, true)],
        statements: [momentAt("begin", 0), momentAt("end", END), {
          type: "relation", id: "plant", meet: "frames", a: { type: "world" }, b: onBody("limb", "tip"), during: spanOf(atMoment("begin")),
          hold: { turnX: open, turnY: open, turnZ: open },
        }],
      });
      const base = acceptStaged(layBase(timed));
      const coefficients: Float64Array = new Float64Array(12);
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 8, END, -highAt(0), -speedAt(0), -highAt(END), -speedAt(END));
      const interval = { start: 0, end: END };
      const below: IMovement = acceptStaged(playMovement(timed, {
        ...base, led: [{ body: 0, interval }], corrections: [], masses: [],
        stated: base.stated.map((one) => ({
          ...one,
          place: { kind: "place", width: 3, times: Float64Array.of(0, END), coefficients },
          attitude: standCurve("attitude", [0, 0, 0, 1], interval),
          ...(stays ? { coordinates: [0, 1].map(() => ({ kind: "scalar" as const, width: 1, times: Float64Array.of(0, END), coefficients: swings })) } : {}),
        })),
      }));
      const plant: number = timed.staging.statements.findIndex((one) => one.statement.id === "plant");
      const work = acceptStaged(solveSpan(timed, below, {
        span: {
          interval, violated: interval, violations: new Int32Array(0), worst: 1, seconds: Float64Array.of(0, END),
          statements: Int32Array.of(plant), unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
        },
        between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
      }, []));
      const { pieces } = acceptStaged(playMovement(timed, { ...below, corrections: work.corrections }));
      const bodyAt = (second: number) => acceptStaged(readPose({ ...timed, pieces, bodies: [0], second, side: second === END ? "left" : "right" }));

      // Near its full length the limb is shorter by a quarter of a link for each squared radian of its bend.
      const turns: number = stays ? 0 : AutoMovieGeometryMath.degrees(2 * Math.sqrt(SINKS));
      const straight: number = Math.abs(bodyAt(leaves ? 0 : END).bodies[0]!.rates![1]!);
      const facts: string = JSON.stringify({ straight, turns, knots: work.knots.map(({ second, pose, yields }) => ({ second, pose: pose.bodies[0], yields })) });
      assert.ok(Math.abs(straight - turns) <= 0.02 * turns + 1e-9, facts);
      const frames = timed.staging.statements[plant]!.frames.filter((frame) => frame.type === "fixed" && frame.body === 0);
      for (let share: number = 0; share <= 16; ++share) {
        const pose = bodyAt((END * share) / 16);
        const { x, y, z } = acceptStaged(placeFramesIn({ ...timed, pose, frames, relations: [] }))[0]!.at.position;
        assert.ok(Math.sqrt(x * x + y * y + z * z) <= 1e-4 * 2 * length, `${share}/16: ${x} ${y} ${z} ${facts}`);
      }
    });

// The hip already moves where the limb is straight, as at a takeoff and a landing. The bend then follows a root.
for (const [name, length] of [["a leg", 0.4375], ["a boom", 3]] as const)
  for (const way of ["leaves", "reaches"] as const)
    for (const gains of [0, 1.5])
      test(`${name} that ${way} its full length at speed keeps its foot, with a gain of ${gains}`, (): void => {
        const open = { type: "open" } as const;
        const until: number = 1 / 30;
        const timed = timeStaging({
          ...TRIAL_SETTING, id: "at-speed", end: atMoment("end"),
          bodies: [placeBody("limb", createReachRig("limb", ["x", "x"], length, 0), {}, true)],
          statements: [momentAt("begin", 0), momentAt("end", until), {
            type: "relation", id: "plant", meet: "frames", a: { type: "world" }, b: onBody("limb", "tip"), during: spanOf(atMoment("begin")),
            hold: { turnX: open, turnY: open, turnZ: open },
          }],
        });
        // The hip sinks by a twentieth of a link in this time.
        const sinks: number = length / 20;
        const [leaves, sign] = [way === "leaves", way === "leaves" ? -1 : 1];
        const highAt = (over: number): number => 2 * length - sinks * (over + gains * over * over) / (1 + gains);
        const speedAt = (over: number): number => sign * sinks * (1 + 2 * gains * over) / (1 + gains) / until;
        const [first, last] = leaves ? [0, 1] : [1, 0];
        const coefficients: Float64Array = new Float64Array(12);
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 8, until, -highAt(first!), -speedAt(first!), -highAt(last!), -speedAt(last!));
        const interval = { start: 0, end: until };
        const base = acceptStaged(layBase(timed));
        const below: IMovement = acceptStaged(playMovement(timed, {
          ...base, led: [{ body: 0, interval }], corrections: [], masses: [],
          stated: base.stated.map((one) => ({
            ...one,
            place: { kind: "place", width: 3, times: Float64Array.of(0, until), coefficients },
            attitude: standCurve("attitude", [0, 0, 0, 1], interval),
          })),
        }));
        const plant: number = timed.staging.statements.findIndex((one) => one.statement.id === "plant");
        const work = acceptStaged(solveSpan(timed, below, {
          span: {
            interval, violated: interval, violations: new Int32Array(0), worst: 1, seconds: Float64Array.of(0, until),
            statements: Int32Array.of(plant), unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
          },
          between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
        }, []));
        const { pieces } = acceptStaged(playMovement(timed, { ...below, corrections: work.corrections }));
        const frames = timed.staging.statements[plant]!.frames.filter((frame) => frame.type === "fixed" && frame.body === 0);
        let most: number = 0;
        for (let share: number = 0; share <= 64; ++share) {
          const pose = acceptStaged(readPose({ ...timed, pieces, bodies: [0], second: (until * share) / 64, side: share === 64 ? "left" : "right" }));
          const { x, y, z } = acceptStaged(placeFramesIn({ ...timed, pose, frames, relations: [] }))[0]!.at.position;
          most = Math.max(most, Math.sqrt(x * x + y * y + z * z));
        }
        // The parabola of the bend itself strays by 0.136 of the way at a steady speed.
        assert.ok(most <= 0.055 * sinks, `${most / sinks}`);
      });

test("a first split of a stretched limb reuses its prior endpoint join without repeating bendStretched", (): void => {
  const open = { type: "open" } as const;
  const length: number = 0.4375;
  const highAt = (second: number): number => length * (2 - second * second * (SINKS - SLOWS * second));
  const speedAt = (second: number): number => -length * second * (2 * SINKS - 3 * SLOWS * second);
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "stretched-reuse", end: atMoment("end"),
    bodies: [placeBody("limb", createReachRig("limb", ["x", "x"], length, 0), {}, true)],
    statements: [momentAt("begin", 0), momentAt("end", END), {
      type: "relation", id: "plant", meet: "frames", a: { type: "world" }, b: onBody("limb", "tip"), during: spanOf(atMoment("begin")),
      hold: { turnX: open, turnY: open, turnZ: open },
    }],
  });
  const base = acceptStaged(layBase(timed));
  const coefficients: Float64Array = new Float64Array(12);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 8, END, -highAt(0), -speedAt(0), -highAt(END), -speedAt(END));
  const interval = { start: 0, end: END };
  const below: IMovement = acceptStaged(playMovement(timed, {
    ...base, led: [{ body: 0, interval }], corrections: [], masses: [],
    stated: base.stated.map((one) => ({
      ...one,
      place: { kind: "place", width: 3, times: Float64Array.of(0, END), coefficients },
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    })),
  }));
  const plant: number = timed.staging.statements.findIndex((one) => one.statement.id === "plant");
  const prior = acceptStaged(solveSpan(timed, below, {
    span: {
      interval, violated: interval, violations: new Int32Array(0), worst: 1, seconds: Float64Array.of(0, END),
      statements: Int32Array.of(plant), unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
    },
    between: [], knots: [], corrections: [], swings: [], findings: [], halved: [], under: null,
  }, []));
  assert.ok(prior.knots.some(({ yields }) => yields !== undefined));
  const run = (guide?: typeof prior) => {
    const joins: number[][] = [];
    const bends: string[] = [];
    const measured: ITimed = {
      ...timed,
      passes: {
        ...timed.passes,
        joinPoses: (input) => {
          joins.push(input.knots.map(({ second }) => second));
          return timed.passes.joinPoses(input);
        },
        solvePose: (unit, request) => {
          if (unit.includes("/bend/")) bends.push(unit);
          return timed.passes.solvePose(unit, request);
        },
      },
    };
    const value = acceptStaged(solveSpan(measured, below, { ...prior, between: [END / 2] }, [], undefined, guide));
    return { joins, bends, value };
  };
  const cold = run();
  const warm = run(prior);
  assert.deepEqual(cold.joins, [[0, END], [0, END / 2, END]]);
  assert.deepEqual(warm.joins, [[0, END / 2, END]]);
  assert.equal(cold.bends.length, 2);
  assert.equal(warm.bends.length, 1);
  assert.deepEqual(warm.value, cold.value);
});
