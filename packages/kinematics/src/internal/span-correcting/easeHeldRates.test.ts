import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { countPassed } from "../approach-laying/countPassed";
import { standCurve } from "../curve-writing/standCurve";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { ISolvedKnot } from "./ISolvedKnot";
import { easeHeldRates } from "./easeHeldRates";

function limitedRig(acceleration: number): IAutoMovieRig {
  const base = createReachRig("limb", ["x", "x"], 0.5, 0);
  return {
    ...base,
    joints: base.joints?.map((joint) =>
      joint.motion.type === "axes"
        ? {
            ...joint,
            motion: {
              ...joint.motion,
              axes: joint.motion.axes.map((axis) => ({ ...axis, acceleration })),
            },
          }
        : joint,
    ),
  };
}

function cubicThrough(
  times: readonly number[],
  values: readonly number[],
  rates: readonly number[],
): IAutoMovieStagedCurve {
  const coefficients = new Float64Array(4 * (times.length - 1));
  for (let i = 0; i + 1 < times.length; ++i)
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
      coefficients,
      4 * i,
      times[i + 1]! - times[i]!,
      values[i]!,
      rates[i]!,
      values[i + 1]!,
      rates[i + 1]!,
    );
  return { kind: "scalar", width: 1, times: Float64Array.from(times), coefficients };
}

describe("easeHeldRates", (): void => {
  test("accepts coupled nullspace easing when a sibling joint rises within its limit, and still eases inside a held plateau with begin.clear", (): void => {
    const accelLimit = 100;
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: "ease-held",
      end: atMoment("end"),
      bodies: [placeBody("limb", limitedRig(accelLimit), {}, true)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 2),
        {
          type: "relation",
          id: "plant",
          meet: "frames",
          during: spanOf(atMoment("begin"), atMoment("end")),
          a: { type: "world" },
          b: onBody("limb", "tip"),
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          begin: { over: 0, clear: 0.02 },
        },
      ],
    });
    const base = acceptStaged(layBase(timed));
    const life = { start: 0, end: 2 };
    const below: readonly IAutoMovieResolvedPieces[] = [{
      ...base.pieces[0]!,
      place: standCurve("place", [0, 0, 0], life),
      attitude: standCurve("attitude", [0, 0, 0, 1], life),
      coordinates: [null, null],
      still: new Float64Array(2),
    }];
    // Joint 0 moves 0 -> 10 -> 20 with spiked interior rate -20 (peak accel 180 > 100).
    // Joint 1 stays at 0 -> 0 -> 0 with rate 0 (peak accel 0).
    // Coupled constraint v0 + v1 = -20 shifts interior rates to (v0 = +10, v1 = -10) -> wait:
    // v0 + v1 = const = -20 -> delta0 = -delta1 = d:
    // Minimizing integral a0^2 + a1^2 over [0,1,2] gives d = +15 -> v0 = -5, v1 = -15:
    // Wait: with v0 + v1 = 10 (initial v0 = 30, v1 = -20? No, pick initial v0 = -20, v1 = 0):
    // Initial: joint 0 has q=[0,10,20], v=[10,-20,10] -> peak accel on [0,1]: |6*10 - 4*10 - 2*(-20)| = 60?
    // Wait: with h=1, q=[0,10,20], v=[10, -30, 10]: a(0)=60-40+60=80, a(1)=-60+20-120=-160 > 100!
    // Joint 1 has q=[0,0,0], v=[0,0,0] -> peak accel 0.
    // Coupling row [1, 1] keeps delta0 + delta1 = 0, so fitHeldRates sets v0 = -10, v1 = -20:
    //   Joint 0: a(0) = 60 - 40 + 20 = 40, a(1) = -60 + 20 - 40 = -80 <= 100 (PASSES!)
    //   Joint 1: a(0) = 40, a(1) = -80 <= 100 (RISES from 0 to 80, STILL <= 100 -> PASSES!)
    // Old code rejected this because 80 > 0 on sibling joint 1 AND because begin.clear marked both axes shaped!
    const times = [0, 1, 2];
    const part: IAutoMovieResolvedPieces = {
      body: 0,
      interval: life,
      holder: -1,
      place: null,
      attitude: null,
      coordinates: [
        cubicThrough(times, [0, 10, 20], [10, -30, 10]),
        cubicThrough(times, [0, 0, 0], [0, 0, 0]),
      ],
      still: new Float64Array(2),
    };
    const limits = { least: -170, most: 170, speed: Infinity, acceleration: accelLimit };
    assert.equal(countPassed(part.coordinates[0]!, limits, 0.5), 1);
    assert.equal(countPassed(part.coordinates[1]!, limits, 0.5), 0);

    const knot = (second: number, q0: number, v0: number, v1: number, tied: boolean): ISolvedKnot => ({
      second,
      pose: {
        bodies: [{
          body: 0,
          root: TRIAL_ORIGIN,
          values: Float64Array.of(q0, 0),
          rates: Float64Array.of(v0, v1),
          velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
        }],
      },
      asked: [{
        statements: Int32Array.of(2),
        after: new Int32Array(0),
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
      }],
      parts: [{
        pose: { bodies: [] },
        answers: [],
        limits: [],
        rounds: 1,
        stopped: "settled",
        eased: true,
        ...(tied ? { rateTies: [[[0, 1], [1, 1]]] } : {}),
      }],
    });
    const knots: readonly ISolvedKnot[] = [
      knot(0, 0, 10, 0, false),
      knot(1, 10, -30, 0, true),
      knot(2, 20, 10, 0, false),
    ];
    const eased = easeHeldRates(timed, below, part, knots);
    assert.notEqual(eased, part);
    assert.equal(countPassed(eased.coordinates[0]!, limits, 0.5), 0);
    assert.equal(countPassed(eased.coordinates[1]!, limits, 0.5), 0);
    // Contact velocity v0 + v1 at t = 1 is preserved identically (-30 + 0 = -30).
    const v0 = AutoMovieGeometryCubicPieceOperations.cubicRate(eased.coordinates[0]!.coefficients, 4, 0);
    const v1 = AutoMovieGeometryCubicPieceOperations.cubicRate(eased.coordinates[1]!.coefficients, 4, 0);
    assert.ok(Math.abs(v0 + v1 - -30) < 1e-12, JSON.stringify({ v0, v1 }));
  });

  test("still blocks easing on knots inside a relation begin.over fade window", (): void => {
    const accelLimit = 100;
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: "ease-held-over",
      end: atMoment("end"),
      bodies: [placeBody("limb", limitedRig(accelLimit), {}, true)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 2),
        {
          type: "relation",
          id: "plant",
          meet: "frames",
          during: spanOf(atMoment("begin"), atMoment("end")),
          a: { type: "world" },
          b: onBody("limb", "tip"),
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          begin: { over: 1.5 },
        },
      ],
    });
    const base = acceptStaged(layBase(timed));
    const life = { start: 0, end: 2 };
    const below: readonly IAutoMovieResolvedPieces[] = [{
      ...base.pieces[0]!,
      place: standCurve("place", [0, 0, 0], life),
      attitude: standCurve("attitude", [0, 0, 0, 1], life),
      coordinates: [null, null],
      still: new Float64Array(2),
    }];
    const times = [0, 1, 2];
    const part: IAutoMovieResolvedPieces = {
      body: 0,
      interval: life,
      holder: -1,
      place: null,
      attitude: null,
      coordinates: [
        cubicThrough(times, [0, 10, 20], [10, -30, 10]),
        cubicThrough(times, [0, 0, 0], [0, 0, 0]),
      ],
      still: new Float64Array(2),
    };
    const knot = (second: number, q0: number, v0: number, tied: boolean): ISolvedKnot => ({
      second,
      pose: {
        bodies: [{
          body: 0,
          root: TRIAL_ORIGIN,
          values: Float64Array.of(q0, 0),
          rates: Float64Array.of(v0, 0),
          velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
        }],
      },
      asked: [{
        statements: Int32Array.of(2),
        after: new Int32Array(0),
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
      }],
      parts: [{
        pose: { bodies: [] },
        answers: [],
        limits: [],
        rounds: 1,
        stopped: "settled",
        eased: true,
        ...(tied ? { rateTies: [[[0, 1], [1, 1]]] } : {}),
      }],
    });
    const knots = [knot(0, 0, 10, false), knot(1, 10, -30, true), knot(2, 20, 10, false)];
    assert.equal(easeHeldRates(timed, below, part, knots), part);
  });

  test("eases held contact rates under an overlapping base statement when no un-solved base knot lies inside", (): void => {
    const accelLimit = 100;
    const limits = { least: -180, most: 180, speed: 1000, acceleration: accelLimit };
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: "ease-held-base",
      end: atMoment("end"),
      bodies: [placeBody("limb", limitedRig(accelLimit), {}, true)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 2),
        {
          type: "relation",
          id: "plant",
          meet: "frames",
          during: spanOf(atMoment("begin"), atMoment("end")),
          a: { type: "world" },
          b: onBody("limb", "tip"),
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        },
        {
          type: "base",
          id: "leg-cycle",
          body: "limb",
          during: spanOf(atMoment("begin"), atMoment("end")),
          pace: { type: "keyed" },
          keys: [
            { at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: 0 }, { of: "h1", axis: "turn", value: 0 }] },
            { at: atMoment("end"), values: [{ of: "h0", axis: "turn", value: 20 }, { of: "h1", axis: "turn", value: 0 }] },
          ],
        },
      ],
    });
    const base = acceptStaged(layBase(timed));
    const life = { start: 0, end: 2 };
    const below: readonly IAutoMovieResolvedPieces[] = [{
      ...base.pieces[0]!,
      place: standCurve("place", [0, 0, 0], life),
      attitude: standCurve("attitude", [0, 0, 0, 1], life),
      coordinates: [null, null],
      still: new Float64Array(2),
    }];
    const times = [0, 1, 2];
    const part: IAutoMovieResolvedPieces = {
      body: 0,
      interval: life,
      holder: -1,
      place: null,
      attitude: null,
      coordinates: [
        cubicThrough(times, [0, 10, 20], [10, -30, 10]),
        cubicThrough(times, [0, 0, 0], [0, 0, 0]),
      ],
      still: new Float64Array(2),
    };
    const knot = (second: number, q0: number, v0: number, tied: boolean): ISolvedKnot => ({
      second,
      pose: {
        bodies: [{
          body: 0,
          root: TRIAL_ORIGIN,
          values: Float64Array.of(q0, 0),
          rates: Float64Array.of(v0, 0),
          velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
        }],
      },
      asked: [{
        statements: Int32Array.of(2),
        after: new Int32Array(0),
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
      }],
      parts: [{
        pose: { bodies: [] },
        answers: [],
        limits: [],
        rounds: 1,
        stopped: "settled",
        eased: true,
        ...(tied ? { rateTies: [[[0, 1], [1, 1]]] } : {}),
      }],
    });
    const knots = [knot(0, 0, 10, false), knot(1, 10, -30, true), knot(2, 20, 10, false)];
    const eased = easeHeldRates(timed, below, part, knots);
    assert.notEqual(eased, part);
    assert.equal(countPassed(eased.coordinates[0]!, limits, 0.5), 0);
    assert.equal(countPassed(eased.coordinates[1]!, limits, 0.5), 0);
    const v0 = AutoMovieGeometryCubicPieceOperations.cubicRate(eased.coordinates[0]!.coefficients, 4, 0);
    const v1 = AutoMovieGeometryCubicPieceOperations.cubicRate(eased.coordinates[1]!.coefficients, 4, 0);
    assert.ok(Math.abs(v0 + v1 - -30) < 1e-12, JSON.stringify({ v0, v1 }));

    // Negative control: an extra interior base knot not in `knots` still refuses.
    const withInteriorBaseKnot: readonly IAutoMovieResolvedPieces[] = [{
      ...below[0]!,
      coordinates: [cubicThrough([0, 0.5, 2], [0, 5, 20], [10, 10, 10]), null],
    }];
    assert.equal(easeHeldRates(timed, withInteriorBaseKnot, part, knots), part);
  });

  test("scopes earlier movement corrections to their own interval and finishes residual acceleration with easeContactGap", (): void => {
    const accelLimit = 85;
    const limits = { least: -170, most: 170, speed: Infinity, acceleration: accelLimit };
    const timed = timeStaging({
      ...TRIAL_SETTING,
      id: "ease-held-scoped-and-contact",
      end: atMoment("end"),
      bodies: [placeBody("limb", limitedRig(accelLimit), {}, true)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 3),
        {
          type: "relation",
          id: "plant",
          meet: "frames",
          during: spanOf(atMoment("begin"), atMoment("end")),
          a: { type: "world" },
          b: onBody("limb", "tip"),
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        },
      ],
    });
    const base = acceptStaged(layBase(timed));
    const life = { start: 0, end: 3 };
    const below: readonly IAutoMovieResolvedPieces[] = [{
      ...base.pieces[0]!,
      place: standCurve("place", [0, 0, 0], life),
      attitude: standCurve("attitude", [0, 0, 0, 1], life),
      coordinates: [null, null],
      still: new Float64Array(2),
    }];
    // Knots at [0, 1, 2, 3]. Earlier correction occupies [0, 1] (disjoint from interior run [1, 2, 3]).
    // On [1, 2, 3] with h=1: joint 0 has q=[0, 10, 20], v=[10, -40, 10] -> peak accel 220 (> 85).
    // Joint 1 has q=[0, 0, 0], v=[0, 0, 0].
    // With tie v0 + v1 = -40: fitHeldRates gives v0 = -15, v1 = -25 -> peak accel on [1, 2] and [2, 3] is 90 (> 85!),
    // which still exceeds 85 as a single cubic, but easeContactGap lowers 90 -> <= 85 while preserving v0 + v1 = -40!
    const times = [0, 1, 2, 3];
    const part: IAutoMovieResolvedPieces = {
      body: 0,
      interval: life,
      holder: -1,
      place: null,
      attitude: null,
      coordinates: [
        cubicThrough(times, [0, 0, 10, 20], [0, 10, -40, 10]),
        cubicThrough(times, [0, 0, 0, 0], [0, 0, 0, 0]),
      ],
      still: new Float64Array(2),
    };
    const knot = (second: number, q0: number, v0: number, tied: boolean): ISolvedKnot => ({
      second,
      pose: {
        bodies: [{
          body: 0,
          root: TRIAL_ORIGIN,
          values: Float64Array.of(q0, 0),
          rates: Float64Array.of(v0, 0),
          velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
        }],
      },
      asked: [{
        statements: Int32Array.of(2),
        after: new Int32Array(0),
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
      }],
      parts: [{
        pose: { bodies: [] },
        answers: [],
        limits: [],
        rounds: 1,
        stopped: "settled",
        eased: true,
        ...(tied ? { rateTies: [[[0, 1], [1, 1]]] } : {}),
      }],
    });
    const knots: readonly ISolvedKnot[] = [
      knot(0, 0, 0, false),
      knot(1, 0, 10, false),
      knot(2, 10, -40, true),
      knot(3, 20, 10, false),
    ];
    const makeMovement = (interval: { start: number; end: number }) => ({
      corrections: [{
        body: 0,
        interval,
        holder: -1,
        place: null,
        attitude: null,
        coordinates: [standCurve("scalar", [0], interval), null],
        still: new Float64Array(2),
      }],
      raised: [],
      runs: [],
      locks: [],
    });

    // A rate-only adjustment moves neither outgoing key, including the track that needs a second split.
    const stepped = easeHeldRates(timed, [{
      ...below[0]!,
      coordinates: [3, -2].map((value) => ({
        ...standCurve("scalar", [0], life), terminal: Float64Array.of(value),
      })),
    }], part, knots, makeMovement({ start: 0, end: 1 }));
    assert.notEqual(stepped, part);
    const outgoing = new Float64Array(1);
    for (const [axis, expected] of [20, 0].entries()) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(stepped.coordinates[axis]!, 3, "right", outgoing);
      assert.equal(outgoing[0], expected);
    }

    // Disjoint earlier correction on [0, 1] must NOT block easing on [1, 2, 3].
    const eased = easeHeldRates(timed, below, part, knots, makeMovement({ start: 0, end: 1 }));
    assert.notEqual(eased, part);
    assert.equal(countPassed(eased.coordinates[0]!, limits, 0.5), 0);
    assert.equal(countPassed(eased.coordinates[1]!, limits, 0.5), 0);
    // Contact velocity at t = 2 must remain exact (-40) on both sides after easeContactGap.
    const vBuf = new Float64Array(1);
    const r0L = new Float64Array(1);
    const r0R = new Float64Array(1);
    const r1L = new Float64Array(1);
    const r1R = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(eased.coordinates[0]!, 2, "left", vBuf, r0L);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(eased.coordinates[0]!, 2, "right", vBuf, r0R);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(eased.coordinates[1]!, 2, "left", vBuf, r1L);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(eased.coordinates[1]!, 2, "right", vBuf, r1R);
    assert.ok(Math.abs(r0L[0]! + r1L[0]! - -40) < 1e-12, JSON.stringify({ r0L: r0L[0], r1L: r1L[0] }));
    assert.ok(Math.abs(r0R[0]! + r1R[0]! - -40) < 1e-12, JSON.stringify({ r0R: r0R[0], r1R: r1R[0] }));

    // Negative control: an earlier correction overlapping [1, 3] STILL blocks easing.
    assert.equal(
      easeHeldRates(timed, below, part, knots, makeMovement({ start: 1.5, end: 2.5 })),
      part,
    );
  });

  test("eases nullspace rates inside an interval goal with a read-only lag addition while blocking targeted additions", (): void => {
    const accelLimit = 100;
    const limits = { least: -170, most: 170, speed: Infinity, acceleration: accelLimit };
    const makeTimed = (targetSelf: boolean) => timeStaging({
      ...TRIAL_SETTING,
      id: targetSelf ? "ease-goal-target" : "ease-goal-read",
      end: atMoment("end"),
      bodies: [placeBody("limb", limitedRig(accelLimit), {}, true)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 2),
        {
          type: "goal",
          id: "aim",
          when: spanOf(atMoment("begin"), atMoment("end")),
          aim: {
            type: "frame",
            in: { type: "world" },
            frame: onBody("limb", "tip"),
            hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          },
        },
        {
          type: "addition",
          id: "trail",
          during: spanOf(atMoment("begin"), atMoment("end")),
          ramp: 0,
          law: { type: "lag", of: { body: "limb", of: targetSelf ? "h1" : "h0", axis: "turn" }, delay: 0.1 },
          on: [
            targetSelf
              ? { type: "coordinate", coordinate: { body: "limb", of: "h0", axis: "turn" }, factor: 0.2 }
              : { type: "frame", frame: onBody("limb", "tip"), in: { type: "world" }, move: { x: 0.1, y: 0, z: 0 } },
          ],
        },
      ],
    });
    const life = { start: 0, end: 2 };
    const part: IAutoMovieResolvedPieces = {
      body: 0,
      interval: life,
      holder: -1,
      place: null,
      attitude: null,
      coordinates: [
        cubicThrough([0, 1, 2], [0, 10, 20], [10, -30, 10]),
        cubicThrough([0, 1, 2], [0, 0, 0], [0, 0, 0]),
      ],
      still: new Float64Array(2),
    };
    const knot = (second: number, q0: number, v0: number, tied: boolean): ISolvedKnot => ({
      second,
      pose: {
        bodies: [{
          body: 0,
          root: TRIAL_ORIGIN,
          values: Float64Array.of(q0, 0),
          rates: Float64Array.of(v0, 0),
          velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
        }],
      },
      asked: [{
        statements: Int32Array.of(2),
        after: new Int32Array(0),
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
      }],
      parts: [{
        pose: { bodies: [] },
        answers: [],
        limits: [],
        rounds: 1,
        stopped: "settled",
        eased: true,
        ...(tied ? { rateTies: [[[0, 1], [1, 1]]] } : {}),
      }],
    });
    const knots = [knot(0, 0, 10, false), knot(1, 10, -30, true), knot(2, 20, 10, false)];

    const readOnly = makeTimed(false);
    const belowRead: readonly IAutoMovieResolvedPieces[] = [{
      ...acceptStaged(layBase(readOnly)).pieces[0]!,
      place: standCurve("place", [0, 0, 0], life),
      attitude: standCurve("attitude", [0, 0, 0, 1], life),
      coordinates: [null, null],
      still: new Float64Array(2),
    }];
    const eased = easeHeldRates(readOnly, belowRead, part, knots);
    assert.notEqual(eased, part);
    assert.equal(countPassed(eased.coordinates[0]!, limits, 0.5), 0);
    assert.equal(countPassed(eased.coordinates[1]!, limits, 0.5), 0);
    const v0 = AutoMovieGeometryCubicPieceOperations.cubicRate(eased.coordinates[0]!.coefficients, 4, 0);
    const v1 = AutoMovieGeometryCubicPieceOperations.cubicRate(eased.coordinates[1]!.coefficients, 4, 0);
    assert.ok(Math.abs(v0 + v1 - -30) < 1e-12);

    const targeted = makeTimed(true);
    const belowTargeted: readonly IAutoMovieResolvedPieces[] = [{
      ...acceptStaged(layBase(targeted)).pieces[0]!,
      place: standCurve("place", [0, 0, 0], life),
      attitude: standCurve("attitude", [0, 0, 0, 1], life),
      coordinates: [null, null],
      still: new Float64Array(2),
    }];
    assert.equal(easeHeldRates(targeted, belowTargeted, part, knots), part);
  });
});
