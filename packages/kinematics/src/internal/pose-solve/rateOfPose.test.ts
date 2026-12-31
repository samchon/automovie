import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPose, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { LASTING } from "../test/LASTING";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { wishFrame } from "../test/wishFrame";
import { holdMissed } from "./holdMissed";
import { holdPose } from "./holdPose";
import { rateOfPose } from "./rateOfPose";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

test("a missed wish needs a reaction only when the caller asks for rates", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const stated = stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 1 }]), fixed: true }],
    statements: [wishFrame({ id: "high", of: { type: "body", body: "arm", frame: "tip" }, hold: { y: 3 } })],
  });
  for (const moving of [false, true]) {
    const near = { bodies: stated.pose.bodies.map((body) => ({
      ...body,
      velocity: moving ? { linear: zero, angular: zero } : null,
      rates: moving ? Float64Array.of(0) : null,
    })) };
    const problem = stateProblem(askPose(stated, { near }));
    const state = readState(problem, near);
    const standing = holdPose(problem, state);
    let reads = 0;
    const observed = { ...state, get misses() { ++reads; return state.misses; } };
    const answer = rateOfPose(problem, observed, standing, false);
    assert.equal(reads, moving ? 1 : 0);
    assert.equal(answer.pose.bodies[0]!.rates !== null, moving);
    assert.deepEqual(answer.pose.bodies[0]!.values, near.bodies[0]!.values);
    reads = 0;
    const eager = holdMissed(problem, observed);
    assert.ok(eager);
    assert.equal(reads, 1);
    assert.deepEqual(answer, rateOfPose(problem, state, eager, false));
  }
});

test("a hinge may arrive at a stop from inside and leave it only toward the inside", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  for (const side of ["left", "right"] as const) for (const sign of [-1, 1]) {
    const range = sign > 0 ? { least: 0, most: 150 } : { least: -150, most: 0 };
    const rig = drawChain("leg", [{ length: 0.5, freedom: { range } }]);
    const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
    for (const rate of [-750, 750]) {
      const near = { bodies: stated.pose.bodies.map((one) => ({
        ...one, velocity: { linear: zero, angular: zero }, rates: Float64Array.of(rate),
      })) };
      const problem = stateProblem(askPose(stated, { near, side }));
      const state = readState(problem, near);
      const held = holdPose(problem, state);
      const expected = (side === "left" ? -1 : 1) * sign * rate > 0 ? rate : 0;
      for (const rests of [true, false]) {
        const answer = rateOfPose(problem, state, held, rests);
        const actual = answer.pose.bodies[0]!.rates![0]!;
        assert.ok(Math.abs(actual - expected) < 1e-9, `${side} ${sign} ${rate} at rest ${rests}: ${actual}`);
        assert.deepEqual(answer.answers, []);
        assert.ok(answer.settled);
      }
    }
  }
});

test("only a passing line or a broken bound needs the rate program for two free turns", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const rig = drawChain("leg", [{ length: 0.5 }, { length: 0.5 }]);
  const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
  const near = { bodies: stated.pose.bodies.map((one) => ({
    ...one, velocity: { linear: zero, angular: zero }, rates: Float64Array.of(-20, 10),
  })) };
  for (const [passes, least, expected, count] of [
    [false, -30, [-20, 10], 0], [false, -18, [-18, 10], 4], [true, -30, [-15, 15], 4],
  ] as const) {
    const problem = stateProblem(askPose(stated, {
      near, passing: passes ? Int32Array.of(0) : Int32Array.of(),
      rates: { least: Float64Array.of(least, -Infinity), most: Float64Array.of(Infinity, Infinity) },
    }));
    const state = readState(problem, near);
    let reads = 0;
    const box = {
      ...state.box,
      get limits() { ++reads; return state.box.limits; },
      lines: [{
        terms: [[0, 1], [1, 1]], room: 0,
        limit: { type: "limit", body: "leg", part: "combined", field: "range", limit: { value: 0, unit: "deg" } },
      }] as const,
    };
    const noted = { ...state, box };
    const hold = holdPose(problem, noted);
    const answer = rateOfPose(problem, noted, hold, true);
    assert.equal(reads, count);
    assert.deepEqual(answer, rateOfPose(problem, noted, hold, false));
    const rates = answer.pose.bodies[0]!.rates!;
    assert.ok(rates.every((rate, index) => Math.abs(rate - expected[index]!) < 1e-9), rates.join(" "));
  }
});

test("bounds of rates change nothing while the rates keep them, and else another joint takes over the rest", (): void => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const [first, second]: readonly number[] = [20, 30];
  const at = (turn: number): readonly [number, number] => [
    AutoMovieGeometryMath.cos(turn * Math.PI / 180), AutoMovieGeometryMath.sin(turn * Math.PI / 180),
  ];
  const [[y, z], [far, high]] = [at(first!), at(first! + second!)];
  const stated: stateBodies.IStated = stateBodies({
    bodies: [
      { fixed: true, rig: drawChain("arm", [{ length: 1, freedom: { rest: first! } }, { length: 1, freedom: { rest: second! } }]) },
      { fixed: true, rig: GROUND_RIG, place: { position: { x: 0, y: y + far, z: z + high }, rotation: { ...zero, w: 1 } } },
    ],
    statements: [wishFrame({
      id: "follow",
      of: { type: "body", body: "arm", frame: "tip" },
      around: { type: "body", body: "ground", frame: "top" },
      hold: { z: 0 },
      when: LASTING,
    })],
  });
  const near: IAutoMovieResolvedPose = {
    bodies: stated.pose.bodies.map((one) => ({
      ...one, velocity: { linear: one.body === 1 ? { ...zero, z: 1 } : zero, angular: zero }, rates: new Float64Array(one.values.length),
    })),
  };
  const solve = (most: number | null) => acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated, {
    near, rounds: 0,
    rates: most === null ? null : { least: Float64Array.of(-Infinity, -Infinity), most: Float64Array.of(most, Infinity) },
  })));
  const unbounded = solve(null);
  const free: Float64Array = unbounded.pose.bodies[0]!.rates!;
  const [row] = unbounded.rateTies ?? [];
  assert.ok(row);
  assert.deepEqual(row.map(([i]) => i), [0, 1]);
  // The contact leaves exactly the rotation about the fixed height. Scaling
  // the row by its tolerance changes neither this ratio nor that motion.
  assert.ok(Math.abs(row[0]![1] / row[1]![1] - (y + far) / far) < 1e-10);
  assert.equal(unbounded.freeRates, undefined);
  const ratesWithin = (most: number): Float64Array => {
    const limited = solve(most);
    assert.equal(limited.rateTies, undefined);
    return limited.pose.bodies[0]!.rates!;
  };
  // The joint farther from the tip has the longer lever, so it takes the greater part.
  assert.ok(free[0]! > free[1]! && free[1]! > 0, free.join(" "));
  assert.deepEqual(ratesWithin(free[0]!), free);
  const [slow, quick] = ratesWithin(free[0]! / 2);
  assert.ok(Math.abs(slow! - free[0]! / 2) <= 1e-6, `${slow} for ${free[0]! / 2}`);
  // The tip still rises with one metre per second.
  const rise: number = (slow! * (y + far) + quick! * far) * Math.PI / 180;
  assert.ok(Math.abs(rise - 1) <= 1e-6, `${rise} m/s`);
});

test("temporary neighbour limits preserve a contact pair for the joint curve fit", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const rig = drawChain("arm", [
    { length: 1, freedom: { acceleration: 40 } },
    { length: 1, freedom: { acceleration: 40 } },
  ]);
  const stated = stateBodies({
    bodies: [{ fixed: true, rig }],
    statements: [wishFrame({
      id: "planted", of: { type: "body", body: "arm", frame: "tip" },
      hold: { z: 0 }, when: LASTING,
    })],
  });
  const near = { bodies: stated.pose.bodies.map((one) => ({
    ...one, velocity: { linear: zero, angular: zero }, rates: Float64Array.of(0, 0),
  })) };
  const reach = {
    jointsOnly: true, from: near, over: 0.5, direction: 1,
    other: { from: near, over: 0.5, direction: -1 },
  } as const;
  const solve = (rates: AutoMovieKinematicsPoseSolve.IRates | null) =>
    acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated, { near, reach, rates })));
  const together = solve(null);
  assert.equal(together.freeRates, undefined);
  const [row] = together.rateTies ?? [];
  assert.ok(row);
  assert.deepEqual(row.map(([column]) => column), [0, 1]);
  // At full extension the shoulder has twice the lever of the elbow.
  assert.ok(Math.abs(row[0]![1] / row[1]![1] - 2) < 1e-12);
  const fixed = solve({ least: Float64Array.of(0, -Infinity), most: Float64Array.of(0, Infinity) });
  assert.equal(fixed.rateTies, undefined);
  assert.deepEqual(fixed.pose, together.pose);
});

test("a short lever in a weaker wish cannot loosen the planted tip", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const stated = stateBodies({
    bodies: [
      { fixed: true, rig: drawChain("leg", [{ length: 1 }, { length: 0.001 }]) },
      { fixed: true, rig: GROUND_RIG },
    ],
    statements: [
      wishFrame({ id: "tip", of: { type: "body", body: "leg", frame: "tip" },
        hold: { z: 0 }, when: LASTING, rank: 100 }),
      wishFrame({ id: "knee", of: { type: "body", body: "leg", frame: "link-2" },
        around: { type: "body", body: "ground", frame: "top" },
        hold: { z: 0 }, when: LASTING, rank: 1000 }),
    ],
  });
  const near = { bodies: stated.pose.bodies.map((one) => ({
    ...one, velocity: { linear: one.body === 1 ? { ...zero, z: 1 } : zero, angular: zero },
    rates: new Float64Array(one.values.length),
  })) };
  const problem = stateProblem(askPose(stated, { near }));
  const state = readState(problem, near);
  const held = holdPose(problem, state);
  const direct = rateOfPose(problem, state, held, true);
  assert.deepEqual(direct, rateOfPose(problem, state, held, false));
  assert.ok(direct.settled);
  const [hip, knee] = direct.pose.bodies[0]!.rates!;
  assert.ok(Math.abs((1.001 * hip! + 0.001 * knee!) * Math.PI / 180) < 1e-8);
  assert.ok(Math.abs(knee!) < 1000 * 180 / Math.PI);
});

test("a radial component cannot change the rate of a single turning link", (): void => {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const [length, turn, speed] of [[1, 0.002, 2], [0.2, -40, -0.4], [7, 110, 0.7]] as const) {
    const angle: number = turn * Math.PI / 180;
    const y: number = AutoMovieGeometryMath.cos(angle);
    const z: number = AutoMovieGeometryMath.sin(angle);
    const stated: stateBodies.IStated = stateBodies({
      bodies: [
        { fixed: true, rig: drawChain("link", [{ length, freedom: { rest: turn } }]) },
        {
          fixed: true, rig: GROUND_RIG,
          place: { position: { x: 0, y: y * length, z: z * length }, rotation: { ...zero, w: 1 } },
        },
      ],
      statements: [wishFrame({
        id: "follow",
        of: { type: "body", body: "link", frame: "tip" },
        around: { type: "body", body: "ground", frame: "top" },
        hold: { y: 0, z: 0 },
        when: LASTING,
      })],
    });
    for (const radial of [0, 0.01, -0.05]) {
      const linear: IAutoMovieVector3 = { x: 0, y: radial * y - speed * z, z: radial * z + speed * y };
      const near: IAutoMovieResolvedPose = {
        bodies: stated.pose.bodies.map((one) => ({
          ...one,
          velocity: { linear: one.body === 1 ? linear : zero, angular: zero },
          rates: new Float64Array(one.values.length),
        })),
      };
      const solved = acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated, { near })));
      const rate: number = solved.pose.bodies[0]!.rates![0]!;
      // The link can follow only the tangential component of the target's velocity.
      assert.ok(Math.abs(length * rate * Math.PI / 180 - speed) <= 1e-9, `${turn} degrees, radial ${radial}: ${rate}`);
    }
  }
});
