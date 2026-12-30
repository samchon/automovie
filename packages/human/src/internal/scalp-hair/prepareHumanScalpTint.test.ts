import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { prepareHumanScalpTint } from "./prepareHumanScalpTint";
import { shadeHumanScalp } from "./shadeHumanScalp";

test("a dye edit never refits scalp coverage, shadow or attachment weights", (): void => {
  for (const count of [8, 16]) {
    const positions: number[] = [];
    const indices: number[] = [];
    for (let i: number = 0; i < count; ++i) {
      positions.push(i * 0.001, 0, i % 2 * 1e-11);
      if (i >= 2) indices.push(i - 2, i - 1, i);
    }
    const mesh = { positions, indices, normals: null };
    const findings: IHumanAppearanceFinding[] = [];
    let samples: number = 0;
    let weights: number = 0;
    const reach = ([x]: readonly number[]): number => {
      ++samples;
      return x! < 0.002 ? 0 : 0.75;
    };
    const cover = Object.assign((): number => {
      ++samples;
      return 0.5;
    }, { bounds: [-1, -1, -1, 1, 1, 1] as const });
    const rides = (): number => {
      ++weights;
      return 0.75;
    };
    let copies: number = 0;
    const fit = prepareHumanScalpTint({
      ...mesh,
      get indices() {
        ++copies;
        return indices;
      },
    }, rides);
    assert.ok(copies > 0);
    copies = 0;
    const paint = fit(reach, cover, findings);
    const cost: number = samples;
    // The longest side is 2 mm. Each field needs one centroid per
    // triangle and one corner per original vertex, including the ends.
    assert.equal(cost, 2 * (count - 2 + count));
    assert.ok(weights <= count);
    const old = paint([1, 1, 1]);
    for (const factors of [[0.2, 1, 0.3], [1, 1, 1]] as const) {
      samples = weights = 0;
      const colors: number[] = paint(factors);
      assert.equal(samples, 0);
      assert.equal(weights, 0);
      const fresh: IHumanAppearanceFinding[] = [];
      assert.deepEqual(colors, shadeHumanScalp(mesh, reach, rides, { cover, factors }, fresh));
      assert.equal(samples, cost);
      assert.deepEqual(findings, fresh);
    }
    assert.deepEqual(paint([1, 1, 1]), old);
    const second: IHumanAppearanceFinding[] = [];
    const compare: IHumanAppearanceFinding[] = [];
    const lighter = (): number => 0.9;
    const next = fit(lighter, cover, second)([1, 1, 1]);
    assert.equal(copies, 0);
    assert.deepEqual(next, shadeHumanScalp(mesh, lighter, rides, { cover, factors: [1, 1, 1] }, compare));
    assert.deepEqual(second, compare);
    assert.deepEqual(paint([1, 1, 1]), old);
  }
});
