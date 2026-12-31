import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedPose } from "@automovie/interface";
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
import { beginPose } from "./beginPose";
import { holdPose } from "./holdPose";
import { movePose } from "./movePose";
import { rateOfPose } from "./rateOfPose";
import { ratesInReach } from "./ratesInReach";
import { readBox } from "./readBox";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

test("the fixed lines around a swing are those of its four diagonals", (): void => {
  const freedom = (least: number, most: number) => ({ range: { least, most }, rest: 0 });
  const rig = drawChain("ball", [{ length: 1, motion: {
    type: "ball", axis: { x: 0, y: 1, z: 0 }, side: { x: 1, y: 0, z: 0 },
    x: freedom(-30, 70), y: freedom(-20, 50), twist: freedom(-90, 90),
  } }]);
  const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
  const [x, y] = [12, -7];
  const problem = stateProblem(askPose(stated, {
    near: { bodies: [{ ...stated.pose.bodies[0]!, values: Float64Array.of(x, y, 0) }] },
  }));
  const pose = beginPose(problem);
  const { lines } = readBox(problem, pose);
  assert.equal(lines.length, 5);
  const [across, along] = [problem.freedoms[0]!.scale, problem.freedoms[1]!.scale];
  for (const [index, degree] of [45, 135, 225, 315].entries()) {
    const angle = AutoMovieGeometryMath.radians(degree);
    const p = AutoMovieGeometryMath.cos(angle) / (index === 0 || index === 3 ? 70 : 30);
    const q = AutoMovieGeometryMath.sin(angle) / (index < 2 ? 50 : 20);
    const [first, second] = lines[index]!.terms;
    assert.deepEqual([first![0], second![0]], [0, 1]);
    assert.ok(Object.is(first![1], p * across) && Object.is(second![1], q * along));
    assert.ok(Object.is(lines[index]!.room, Math.max(0, 1 - p * x - q * y)));
  }
});

test("the reachable hinge branch beats the nearer mirror without moving either neighbour", (): void => {
  const rig = drawChain("bar", [{ length: 1, freedom: { speed: 100, rest: -60 } }]);
  const stated = stateBodies({
    bodies: [{ rig, fixed: true }, {
      rig: GROUND_RIG, fixed: true,
      place: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
    statements: [wishFrame({
      id: "height", of: { type: "body", body: "bar", frame: "tip" },
      around: { type: "body", body: "ground", frame: "top" }, hold: { y: 0 }, when: LASTING,
    })],
  });
  const at = (angle: number) => ({
    over: 0.1, from: { bodies: [{ ...stated.pose.bodies[0]!, values: Float64Array.of(angle) }] },
  });
  const reach = { ...at(55), other: at(65), jointsOnly: true };
  const props = askPose(stated, { reach });
  const problem = stateProblem(props);
  const start = beginPose(problem);
  assert.equal(start.bodies[0]!.values[0], 55);
  const box = readBox(problem, start);
  assert.equal(box.least[0], 0);
  assert.ok(Math.abs(box.most[0]! - Math.PI / 18) < 1e-15);
  assert.equal(movePose(problem, start, Float64Array.of(1)).bodies[0]!.values[0], 65);
  const solve = AutoMovieKinematicsPoseSolve.solve;
  const angle = acceptStaged(solve(props)).pose.bodies[0]!.values[0]!;
  assert.ok(Math.abs(angle - 60) < 0.1, String(angle));
  assert.equal(acceptStaged(solve(askPose(stated))).pose.bodies[0]!.values[0], -60);
  assert.deepEqual(reach, { ...at(55), other: at(65), jointsOnly: true });
});

test("a joint ramps to its speed cap from the tangent on either side", () => {
  const rig = drawChain("bar", [{ length: 1, freedom: { speed: 1, acceleration: 4 } }]);
  const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
  const zero = { x: 0, y: 0, z: 0 };
  const at = (value: number): IAutoMovieResolvedPose => ({
    bodies: [{ ...stated.pose.bodies[0]!, values: Float64Array.of(value),
      velocity: { linear: zero, angular: zero }, rates: Float64Array.of(0.5) }],
  });
  for (const direction of [-1, 1] as const) {
    const reach = { from: at(0), over: 1, direction, jointsOnly: true };
    // Reaching +1 takes 1/8 second and loses 1/32 degree. Reversing to -1
    // takes 3/8 second and loses 9/32 degree.
    for (const [asked, found] of [[2, 31 / 32], [-2, -23 / 32], [0.5, 0.5]] as const) {
      const problem = stateProblem(askPose(stated, { reach, near: at(direction * asked) }));
      assert.equal(beginPose(problem).bodies[0]!.values[0], direction * found);
    }
  }
});

test("joint acceleration confines a short passage to its two tangents and keeps the passing rate", () => {
  const rig = drawChain("bar", [{ length: 1, freedom: { acceleration: 8 } }]);
  const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
  const zero = { x: 0, y: 0, z: 0 };
  const at = (angle: number, rate: number): IAutoMovieResolvedPose => ({
    bodies: [{ ...stated.pose.bodies[0]!, values: Float64Array.of(angle),
      velocity: { linear: zero, angular: zero }, rates: Float64Array.of(rate) }],
  });
  const reach = {
    from: at(0, 0), over: 0.125, direction: 1, jointsOnly: true,
    other: { from: at(0.25, 2), over: 0.125, direction: -1 },
  } as const;
  const problem = stateProblem(askPose(stated, { reach, near: at(1, 1), passing: Int32Array.of(0) }));
  const pose = beginPose(problem);
  assert.equal(pose.bodies[0]!.values[0], 0.0625);
  const state = readState(problem, pose);
  assert.equal(state.box.limits[1]?.field, "acceleration");
  assert.deepEqual(state.box.limits[1]?.limit, { value: 8, unit: "deg/s2" });
  const answer = rateOfPose(problem, state, holdPose(problem, state), false);
  assert.ok(Math.abs(answer.pose.bodies[0]!.rates![0]! - 1) < 1e-10);

  const backward = { ...reach.other, jointsOnly: true };
  const fromRight = stateProblem(askPose(stated, { reach: backward, near: at(-1, 1) }));
  assert.equal(beginPose(fromRight).bodies[0]!.values[0], -0.0625);
  const conflict = { ...reach, other: { ...reach.other, from: at(1, 2) } };
  const reopened = stateProblem(askPose(stated, { reach: conflict, near: at(0.5, 1) }));
  assert.equal(beginPose(reopened).bodies[0]!.values[0], 0.5);
});

test("two tangents that exclude each other leave the values between them and none that misses both by more", () => {
  const rig = drawChain("bar", [{ length: 1, freedom: { acceleration: 8, speed: 100 } }]);
  const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
  const zero = { x: 0, y: 0, z: 0 };
  const at = (angle: number, rate: number): IAutoMovieResolvedPose => ({
    bodies: [{ ...stated.pose.bodies[0]!, values: Float64Array.of(angle),
      velocity: { linear: zero, angular: zero }, rates: Float64Array.of(rate) }],
  });
  // The left one allows -0.0625 to 0.0625 degrees, the right one 0.6875 to 0.8125.
  const reach = {
    from: at(0, 0), over: 0.125, direction: 1, jointsOnly: true,
    other: { from: at(1, 2), over: 0.125, direction: -1 },
  } as const;
  for (const [asked, found] of [[-9, -0.0625], [-0.05, -0.05], [0.4, 0.4], [0.8, 0.8], [9, 0.8125]] as const) {
    const problem = stateProblem(askPose(stated, { reach, near: at(asked, 0) }));
    assert.ok(Math.abs(beginPose(problem).bodies[0]!.values[0]! - found) < 1e-12);
  }
  // The speed still holds where the tangents leave more than it.
  const quick = { ...reach, other: { ...reach.other, from: at(20, 2) } };
  for (const [asked, found] of [[0, 7.5], [9, 9], [30, 12.5]] as const) {
    const problem = stateProblem(askPose(stated, { reach: quick, near: at(asked, 0) }));
    assert.equal(beginPose(problem).bodies[0]!.values[0], found);
  }
});

test.each([-1, 1])("a reversing hinge admits one tangent for both cubic gaps, sign %i", (sign) => {
  const rig = drawChain("hinge", [{ length: 1, freedom: { acceleration: 12 } }]);
  const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
  const zero = { x: 0, y: 0, z: 0 };
  const at = (value: number): IAutoMovieResolvedPose => ({
    bodies: [{ ...stated.pose.bodies[0]!, values: Float64Array.of(value),
      velocity: { linear: zero, angular: zero }, rates: Float64Array.of(0) }],
  });
  for (const [left, right, angle, tangent] of [[0.5, 0.5, 0.5, 0], [0.25, 0.5, 0.2, 0.9],
    [0.5, 0.25, 0.2, -0.9]] as const) {
    const reach = {
      jointsOnly: true, from: at(0), over: left, direction: 1 as const,
      other: { from: at(0), over: right, direction: -1 as const },
    };
    const problem = stateProblem(askPose(stated, { near: at(sign), reach }));
    const pose = beginPose(problem);
    const value = pose.bodies[0]!.values[0]!;
    assert.ok(Math.abs(value - sign * angle) < 1e-12, String(value));
    const state = readState(problem, pose);
    const answer = rateOfPose(problem, state, holdPose(problem, state), false);
    const rate = answer.pose.bodies[0]!.rates![0]!;
    assert.ok(Math.abs(rate - sign * tangent) < 1e-10, String(rate));
    // Both endpoint accelerations bound the entire affine acceleration of each cubic.
    for (const h of [left, -right]) {
      const mean = value / h;
      assert.ok(Math.abs((6 * mean - 2 * rate) / h) <= 12 + 1e-10);
      assert.ok(Math.abs((6 * mean - 4 * rate) / h) <= 12 + 1e-10);
    }
  }
});

test.each([-1, 1])("a ramp reaching the speed cap before the knot keeps the closest legal tangent, sign %i", (sign) => {
  const rig = drawChain("arm", [{ length: 1, freedom: { acceleration: 4, speed: 3 } }]);
  const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
  const zero = { x: 0, y: 0, z: 0 };
  const at = (angle: number): IAutoMovieResolvedPose => ({
    bodies: [{ ...stated.pose.bodies[0]!, values: Float64Array.of(angle),
      velocity: { linear: zero, angular: zero }, rates: Float64Array.of(0) }],
  });
  // The ramp reaches 3 at 0.75 s. Its area is 1.125 + 0.75 degrees.
  // For one cubic the first acceleration requires v >= 3.625.
  const near = at(sign * 1.875);
  const reach = { jointsOnly: true, from: at(0), over: 1, direction: 1 } as const;
  for (const cap of [3, 2.5]) {
    const rates = cap === 3 ? null : { least: Float64Array.of(-cap), most: Float64Array.of(cap) };
    const problem = stateProblem(askPose(stated, { near, reach, rates }));
    const state = readState(problem, near);
    const expected = sign * cap;
    assert.deepEqual(ratesInReach(problem, state), { least: Float64Array.of(expected), most: Float64Array.of(expected) });
    const pose = rateOfPose(problem, state, holdPose(problem, state), false).pose;
    assert.ok(Math.abs(pose.bodies[0]!.rates![0]! - expected) < 1e-10);
    assert.ok(Math.abs(6 * sign * 1.875 - 2 * expected) > 4, "the cubic still misses acceleration");
  }
});

test("the two Hermite accelerations agree on a free tangent without changing the caller's rates", () => {
  const rig = drawChain("slide", [{ length: 1, freedom: { acceleration: 4, speed: 3 } }]);
  const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
  const zero = { x: 0, y: 0, z: 0 };
  const at = (angle: number): IAutoMovieResolvedPose => ({
    bodies: [{ ...stated.pose.bodies[0]!, values: Float64Array.of(angle),
      velocity: { linear: zero, angular: zero }, rates: Float64Array.of(0) }],
  });
  const bounds = { least: Float64Array.of(-3), most: Float64Array.of(3) };
  // At this reversal the left allows [1.25, 1.625], right [-1.625, -1.25].
  // Beyond the nearer endpoints only the opposite miss increases.
  const joint = at(0.375);
  const reversal = stateProblem(askPose(stated, { near: joint, reach: {
    jointsOnly: true, from: at(0), over: 0.5, direction: 1,
    other: { from: at(0), over: 0.5, direction: -1 },
  } }));
  assert.deepEqual(ratesInReach(reversal, readState(reversal, joint)), {
    least: Float64Array.of(-1.25), most: Float64Array.of(1.25),
  });
  for (const sign of [-1, 1]) {
    const near = at(sign / 2);
    const reach = {
      jointsOnly: true, from: at(0), over: 0.5, direction: 1 as const,
      other: { from: at(sign), over: 0.5, direction: -1 as const },
    };
    const problem = stateProblem(askPose(stated, { near, reach, rates: bounds }));
    const state = readState(problem, near);
    assert.deepEqual(ratesInReach(problem, state), {
      least: Float64Array.of(2 * sign), most: Float64Array.of(2 * sign),
    });
    const hold = holdPose(problem, state);
    for (const rests of [false, true]) {
      const answer = rateOfPose(problem, state, hold, rests);
      assert.ok(Math.abs(answer.pose.bodies[0]!.rates![0]! - 2 * sign) < 1e-10);
    }
    const back = { ...reach, other: { ...reach.other, from: at(0) } };
    const conflict = stateProblem(askPose(stated, { near, reach: back, rates: bounds }));
    // One gap asks for 2 and the other one for -2. A rate beyond either misses both by more.
    assert.deepEqual(ratesInReach(conflict, state), { least: Float64Array.of(-2), most: Float64Array.of(2) });
    const fixed = { least: Float64Array.of(0), most: Float64Array.of(0) };
    assert.equal(ratesInReach(stateProblem(askPose(stated, { near, reach, rates: fixed })), state), fixed);
    assert.deepEqual(bounds, { least: Float64Array.of(-3), most: Float64Array.of(3) });
  }
});

test("a unique passage at maximum speed is no stop, and other axes keep their room", (): void => {
  const rig = drawChain("links", [
    { length: 1, freedom: { speed: 100 } },
    { length: 1 },
    { length: 1, freedom: { speed: 1, range: { least: -180, most: 180 } } },
  ]);
  const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
  const zero = { x: 0, y: 0, z: 0 };
  const at = (angle: number): IAutoMovieResolvedPose => ({
    bodies: [{ ...stated.pose.bodies[0]!, values: Float64Array.of(angle, angle, angle),
      velocity: { linear: zero, angular: zero }, rates: Float64Array.of(100, 0, 0) }],
  });
  const reach = { from: at(0), over: 0.1, other: { from: at(20), over: 0.1 }, jointsOnly: true };
  const problem = stateProblem(askPose(stated, { reach, near: at(0), passing: Int32Array.of(0) }));
  const pose = beginPose(problem);
  assert.deepEqual(pose.bodies[0]!.values, Float64Array.of(10, 0, 0));
  const state = readState(problem, pose);
  const hold = holdPose(problem, state);
  for (const rests of [true, false]) {
    const answer = rateOfPose(problem, state, hold, rests);
    assert.ok(Math.abs(answer.pose.bodies[0]!.rates![0]! - 100) < 1e-10);
    assert.deepEqual(answer.freeRates, Int32Array.of(0, 1, 2));
  }
});
