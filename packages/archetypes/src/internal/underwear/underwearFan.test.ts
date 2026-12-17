import { nclose } from "@automovie/config";
import { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IUnderwearShell } from "./IUnderwearShell";
import { prepareUnderwearOffset } from "./prepareUnderwearOffset";

test("a cut edge must clear the omitted skin panel as well as the visible panel", () => {
  const indices: number[] = [0, 1, 2, 0, 2, 3];
  const skin: number[] = [0, 0, 0, 0.02, 0, 0, 0, 0.02, 0, 0.02, 0, 0.02];
  const shell: IUnderwearShell = {
    name: "fold", positions: skin.slice(0, 9), indices: [0, 1, 2],
    sources: [0, 1, 2], partners: [0, 1, 2], blends: [0, 0, 0], colors: new Array<number>(9).fill(1),
  };
  const fit = prepareUnderwearOffset({ joints: {}, positions: skin, indices }, [shell], undefined);
  // The two unit normals are 135 degrees apart. Reducing the hidden
  // triangle's area rotates the smooth normal without changing the fold.
  for (const span of [0.02, 0.005, 0.02]) {
    skin[9] = span;
    skin[11] = span;
    shell.positions = skin.slice(0, 9);
    fit(skin, shell);
    const layer: Float32Array = Float32Array.from(shell.positions);
    const expected: number = 0.002 * Math.cos(3 * Math.PI / 8);
    for (const i of [0, 6]) {
      assert.ok(nclose(layer[i+2]!, expected, 1e-10));
      assert.ok(nclose((layer[i]! - layer[i+2]!) / Math.SQRT2, expected, 1e-10));
    }
    const measured = Contact.check({
      cloth: { start: layer, end: layer, indices: shell.indices, deviation: 0 },
      wearer: { start: skin, end: skin, indices, deviation: 0 },
      clearance: 0.0005, selfClearance: 0.0005, activation: 0, timeTolerance: 1, budget: 1,
    });
    assert.ok(measured.success);
  }
  // Increasing the slope puts the bisector out of reach. The design
  // standoff remains 2 mm and the actual two-triangle test must fail.
  skin[9] = 0.04;
  shell.positions = skin.slice(0, 9);
  fit(skin, shell);
  assert.ok(Math.hypot(...shell.positions.slice(0, 3)) <= 0.002 + Number.EPSILON);
  const measured = Contact.check({
    cloth: { start: shell.positions, end: shell.positions, indices: shell.indices, deviation: 0 },
    wearer: { start: skin, end: skin, indices, deviation: 0 },
    clearance: 0.0005, selfClearance: 0.0005, activation: 0, timeTolerance: 1, budget: 1,
  });
  assert.ok(!measured.success);
});

test("an edge anchor shares exactly the fan of that edge", () => {
  // The second skin triangle touches vertex 0 but does not contain
  // the midpoint of edge (0,1). Its plane cannot bind that midpoint.
  const skin: number[] = [0, 0, 0, 0.02, 0, 0, 0, 0.02, 0, 0.02, 0, 0.02];
  const shell: IUnderwearShell = {
    name: "midpoint", positions: [0.01, 0, 0, 0.02, 0, 0, 0.01, 0.01, 0], indices: [0, 1, 2],
    sources: [0, 1, 2], partners: [1, 1, 1], blends: [0.5, 0, 0.5], colors: new Array<number>(9).fill(1),
  };
  prepareUnderwearOffset({ joints: {}, positions: skin, indices: [0, 1, 2, 0, 2, 3] }, [shell], undefined)(skin, shell);
  const normal: number = 0.002 / Math.SQRT2;
  assert.ok(nclose(shell.positions[0]!, 0.01 + normal, 1e-14));
  assert.ok(nclose(shell.positions[2]!, normal, 1e-14));
});
