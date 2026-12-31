import assert from "node:assert/strict";
import { test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { fixedBends } from "./fixedBends";
import { movePose } from "./movePose";
import { pullSlope } from "./pullSlope";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

const make = (fixed: boolean) => {
  const problem = stateProblem(askPose(stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 0.25 }, { length: 0.75 }]), fixed }],
    statements: [
      wishFrame({ id: "bend", of: onBody("arm", "tip"), hold: { y: 0.8 } }),
      wishFrame({ id: "other", of: onBody("arm", "tip"), hold: { x: 0, z: 0 } }),
    ],
  })));
  const state = readState(problem, problem.props.near);
  const y = state.rows.flat().find((row) => row.part === "y" && !row.implied)!;
  const pulls = new Map([[y, y.tolerance]]);
  return { problem, state, pulls };
};

test("the signed bend of two links agrees with the carried slope in both directions", () => {
  const { problem, state, pulls } = make(true);
  const steps = Float64Array.of(0.5, 2);
  const { matrix: seen, numeric } = fixedBends(problem, state, pulls, steps);
  assert.equal(numeric.size, 0);
  const slope = pullSlope(problem, pulls);
  assert.ok(slope);
  // y = .25 cos(q0) + .75 cos(q0 + q1).
  const expected = [[-0.25, -0.75], [-0.75, -3]];
  for (const i of [0, 1]) {
    const h = 1e-5;
    const at = (t: number) => slope(movePose(problem, state.pose,
      Float64Array.from(steps, (step, j) => i === j ? t * step : 0)))!;
    const high = at(h);
    const low = at(-h);
    for (const j of [0, 1]) {
      const bend = seen[i]![j]!;
      assert.ok(Math.abs(bend - expected[i]![j]!) < 1e-12);
      assert.ok(Math.abs(bend - (high[j]! - low[j]!) * steps[j]! / (2 * h)) < 1e-8);
    }
  }
});

test("a free root computes exact spin curvature matching pullSlope while pullSlope reads only the pulling wish", () => {
  const { problem, state, pulls } = make(false);
  const steps = Float64Array.of(0.5, 0.5, 0.5, 0.4, 0.3, 0.2, 0.5, 2);
  const { matrix: seen, numeric } = fixedBends(problem, state, pulls, steps);
  assert.equal(numeric.size, 0, "fixedBends must handle root spin analytically");
  const other = state.rows.flat().find((row) => row.part === "z" && !row.implied)!;
  let reads = 0;
  const watched = new Proxy(other.ask!, {
    get(target, key) {
      ++reads;
      return Reflect.get(target, key, target);
    },
  });
  const asks = new Map(problem.ground.asks);
  asks.set(other.statement, [watched]);
  const ground = { ...problem.ground, asks };
  const slope = pullSlope({ ...problem, ground }, pulls);
  assert.ok(slope);
  const here = slope(state.pose);
  assert.ok(here);
  assert.equal(reads, 0);
  const full = readState({ ...problem, ground }, state.pose);
  assert.ok(reads > 0);
  const row = full.rows.flat().find((one) => one.part === "y" && !one.implied)!;
  assert.deepEqual(here, row.change.map((v) => v * row.tolerance));
  // Verify every entry (root shift, root spin, spin-spin, spin-turn, turn-turn) against central FD.
  const h = 1e-5;
  for (let i = 0; i < steps.length; ++i) {
    const at = (t: number) => slope(movePose(problem, state.pose,
      Float64Array.from(steps, (step, j) => i === j ? t * step : 0)))!;
    const high = at(h);
    const low = at(-h);
    for (let j = 0; j < steps.length; ++j) {
      const fd = (high[j]! - low[j]!) * steps[j]! / (2 * h);
      assert.ok(
        Math.abs(seen[i]![j]! - fd) < 1e-7,
        `entry (${i},${j}): analytic=${seen[i]![j]} fd=${fd}`,
      );
    }
  }
});

test("a stationary reference body needs differences only for the rotation pull", () => {
  const stated = stateBodies({
    bodies: [
      {
        rig: drawChain("floor", [{ length: 0.5 }]),
        fixed: true,
        place: { position: { x: 0.2, y: 0.1, z: -0.3 }, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } },
      },
      { rig: drawChain("arm", [{ length: 0.25 }, { length: 0.75 }]), fixed: false },
    ],
    statements: [
      wishFrame({
        id: "onFloor",
        of: onBody("arm", "tip"),
        around: onBody("floor"),
        hold: { x: 0.1, y: 0.8, z: 0.2, turnX: 0 },
      }),
    ],
  });
  const baseProps = askPose(stated);
  // Solve only for body 1 ("arm"); body 0 ("floor") is a stationary reference body.
  const problem = stateProblem({
    ...baseProps,
    part: {
      ...baseProps.part,
      unknowns: baseProps.part.unknowns.filter(({ body }) => body === 1),
    },
    costs: baseProps.costs.slice(baseProps.costs.length - 8),
  });
  const state = readState(problem, problem.props.near);
  const steps = new Float64Array(problem.freedoms.length).fill(1);
  const turnRow = state.rows.flat().find((row) => row.part === "turnX" && !row.implied)!;
  const yRow = state.rows.flat().find((row) => row.part === "y" && !row.implied)!;
  const pulls = new Map([[yRow, yRow.tolerance]]);
  const { matrix: seen, numeric } = fixedBends(problem, state, pulls, steps);
  assert.equal(numeric.size, 0);
  const zRow = state.rows.flat().find((row) => row.part === "z" && !row.implied)!;
  const exact = fixedBends(problem, state, new Map([...pulls, [zRow, zRow.tolerance]]), steps);
  const mixed = fixedBends(problem, state, new Map([
    [yRow, yRow.tolerance], [turnRow, turnRow.tolerance], [zRow, zRow.tolerance],
  ]), steps);
  assert.deepEqual(mixed.matrix, exact.matrix);
  assert.deepEqual([...mixed.numeric], [[turnRow, turnRow.tolerance]]);
  const slope = pullSlope(problem, pulls)!;
  const h = 1e-5;
  for (let i = 0; i < steps.length; ++i) {
    const at = (t: number) => slope(movePose(problem, state.pose,
      Float64Array.from(steps, (step, j) => i === j ? t * step : 0)))!;
    const high = at(h);
    const low = at(-h);
    for (let j = 0; j < steps.length; ++j) {
      const fd = (high[j]! - low[j]!) * steps[j]! / (2 * h);
      assert.ok(Math.abs(seen[i]![j]! - fd) < 1e-7, `stationary ref (${i},${j}): ${seen[i]![j]} vs ${fd}`);
    }
  }
});

test("fixedBends indexes links in O(1) per coordinate instead of scanning rig.links", (): void => {
  const countScans = (length: number): { readonly indexed: number; readonly fallback: number } => {
    const rig = drawChain("chain", Array.from({ length }, () => ({ length: 1 / length })));
    const problem = stateProblem(askPose(stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [wishFrame({ id: "bend", of: onBody("chain", "tip"), hold: { y: 0.8 } })],
    })));
    const state = readState(problem, problem.props.near);
    const y = state.rows.flat().find((row) => row.part === "y" && !row.implied)!;
    const pulls = new Map([[y, y.tolerance]]);
    const steps = new Float64Array(problem.freedoms.length).fill(1);
    const measure = (withIndex: boolean): number => {
      let accesses: number = 0;
      const body = problem.bodies[0]!;
      const links = new Proxy(body.rig.links, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++accesses;
          return Reflect.get(target, prop, receiver);
        },
      });
      const watched = {
        ...problem,
        bodies: [{ ...body, linkOf: withIndex ? body.linkOf : undefined, rig: { ...body.rig, links } }],
      };
      const result = fixedBends(watched, state, pulls, steps);
      assert.equal(result.numeric.size, 0);
      return accesses;
    };
    return { indexed: measure(true), fallback: measure(false) };
  };
  const four = countScans(4);
  const eight = countScans(8);
  assert.equal(four.indexed, 4, "one link lookup per turn coordinate for 4 links");
  assert.equal(eight.indexed, 8, "one link lookup per turn coordinate for 8 links");
  assert.ok(eight.fallback > eight.indexed * 2, "unindexed scan grows quadratically");
});
