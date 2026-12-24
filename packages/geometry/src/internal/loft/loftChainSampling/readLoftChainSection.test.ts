import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readLoftChainSection } from "./readLoftChainSection";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

function chain(basis: "spline" | undefined, order: number): IAutoMovieLoftChain {
  return {
    name: "section",
    ...(basis === undefined ? {} : { basis }),
    order,
    rule: "polar",
    samples: 4,
    layers: [],
  };
}

describe("readLoftChainSection", () => {
  test("reads a first-harmonic circle and its phase tangent by default", () => {
    // [x0, x1c, x1s, z0, z1c, z1s]: x = 3 cos t, z = 3 sin t.
    const [x, z, dx, dz] = readLoftChainSection(
      chain(undefined, 1),
      [0, 3, 0, 0, 0, 3],
      Math.PI / 3,
    );
    assert.ok(Math.abs(x - 1.5) < 1e-12);
    assert.ok(Math.abs(z - 3 * Math.sin(Math.PI / 3)) < 1e-12);
    assert.ok(Math.abs(dx + 3 * Math.sin(Math.PI / 3)) < 1e-12);
    assert.ok(Math.abs(dz - 1.5) < 1e-12);
  });

  test("reads constant spline controls as one fixed point", () => {
    const out: [number, number, number, number] = readLoftChainSection(
      chain("spline", 4),
      [2, 2, 2, 2, -5, -5, -5, -5],
      1.234,
    );
    assert.ok(Math.abs(out[0] - 2) < 1e-12);
    assert.ok(Math.abs(out[1] + 5) < 1e-12);
    assert.ok(Math.abs(out[2]) < 1e-12);
    assert.ok(Math.abs(out[3]) < 1e-12);
  });
});
