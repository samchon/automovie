import { nclose } from "@automovie/config";
import { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISkirtRelaxation } from "./ISkirtRelaxation";
import { prepareSkirtProjection } from "./prepareSkirtProjection";
import { relaxSkirtSupport } from "./relaxSkirtSupport";

test("balance an edge sliding on two vertical guides over a skin vertex", () => {
  const r: number = 0.002;
  const indices: number[] = [0, 1, 2];
  const skin: number[] = [0, 0, 0, -0.001, -0.005, -0.001, 0.001, -0.005, 0.001];
  const wearer = { start: skin, end: skin, indices, deviation: 0 };
  function measure(p: Float64Array): Contact.ISupport {
    const result = Contact.check({
      cloth: { start: p, end: p, indices, deviation: 0 }, wearer, collectSupport: true,
      clearance: 0, selfClearance: 0, activation: 2 * r, timeTolerance: 1, budget: 1,
    });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value.support![0]!;
  }
  // At equal height, the derivative of the next signed height difference
  // is -(r / width)². Include both sides of the alternating instability.
  for (const width of [0.6 * r, r, 2 * r]) {
    const q: Float64Array = Float64Array.of(-width, r - 5.5e-6, 0, width, r + 5.5e-6, 0, 0, 0.012, 0.001);
    let history: ISkirtRelaxation | undefined;
    for (let i: number = 0; i < 24; ++i) {
      const pair = measure(q);
      const { weights } = pair.cloth;
      const x: number = width * (weights[1] - weights[0]);
      // Only the two heights are free. Subtract the fixed part of n·p.
      const offset: number = (r - pair.normal.x * x) / pair.normal.y;
      const project = prepareSkirtProjection(3, 0, [
        { x: 0, y: 1, z: 0, offset, corners: indices, weights },
      ], 0, 0, Float64Array.of(1, 1, 1));
      const trial: Float64Array = Float64Array.of(-width, 0, 0, width, 0, 0, 0, 0.012, 0.001);
      assert.ok(project(trial));
      history = relaxSkirtSupport(q, trial, [pair], history);
      if (history.delta.every((d) => Math.abs(d) <= 1e-14)) break;
      for (let j: number = 0; j < q.length; ++j) q[j]! += history.fraction * history.delta[j]!;
    }
    // Equal unit springs attain their minimum at y1 = y2 = r. The
    // midpoint alone requires (y1+y2)/2 >= r, and equality is feasible.
    assert.ok(nclose(q[1]!, r, 1e-14));
    assert.ok(nclose(q[4]!, r, 1e-14));
    assert.ok(nclose(measure(q).gap, r, 1e-14));
    assert.ok(history?.delta.every((d) => Math.abs(d) <= 1e-14));
  }
});

test("discard the secant when a support feature changes", () => {
  const pair: Contact.ISupport = {
    cloth: { face: 1, weights: [0.5, 0.5, 0] },
    wearer: { face: 2, weights: [1, 0, 0] },
    normal: { x: 0, y: 1, z: 0 }, gap: 0.001,
  };
  const start: Float64Array = Float64Array.of(0, 0, 0);
  const end: Float64Array = Float64Array.of(0, 0.001, 0);
  const prior = relaxSkirtSupport(start, end, [pair]);
  assert.equal(relaxSkirtSupport(start, end, [pair], prior).fraction, 1);
  // Two reports of a shared feature still describe the same branch.
  const repeated = relaxSkirtSupport(end, start, [pair, pair], prior);
  assert.equal(end[1]! + repeated.fraction * repeated.delta[1]!, 0.0005);
  assert.equal(relaxSkirtSupport(end, start, [pair, {
    ...pair, wearer: { ...pair.wearer, face: 3 },
  }], prior).fraction, 1);
  assert.equal(relaxSkirtSupport(end, start, [
    { ...pair, wearer: { ...pair.wearer, face: 3 } },
  ], prior).fraction, 1);
  assert.equal(relaxSkirtSupport(end, start, [
    { ...pair, cloth: { face: 1, weights: [0.5, 0, 0.5] } },
  ], prior).fraction, 1);
});
