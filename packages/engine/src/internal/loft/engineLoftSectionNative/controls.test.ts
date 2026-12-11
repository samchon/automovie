import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieViewSectionField } from "@automovie/interface";

import { controls } from "./controls";

const E: number = Math.SQRT2 - 1;
const flat = (v: number): IAutoMovieViewSectionField.IStationJet => [v, 0, 0];

describe("controls", () => {
  test("places each guide on its support line with a tangent along increasing phase", () => {
    const out = controls(
      [[1, 0.1, 0.01], flat(2), flat(3), flat(4)],
      [flat(E), flat(E), flat(E), flat(E)],
      undefined,
      undefined,
    );
    assert.ok(out.success && out.value !== null);
    if (!out.success) return;
    assert.deepEqual(out.value.points, [
      [
        [1, 0.1, 0, 0.01, 0, 0],
        [0, 0, 0, 0, 0, 0],
      ],
      [
        [0, 0, 0, 0, 0, 0],
        [2, 0, 0, 0, 0, 0],
      ],
      [
        [-3, -0, -0, -0, -0, -0],
        [0, 0, 0, 0, 0, 0],
      ],
      [
        [0, 0, 0, 0, 0, 0],
        [-4, -0, -0, -0, -0, -0],
      ],
    ]);
    assert.deepEqual(
      out.value.tangents.map((t) => [t[0][0], t[1][0]]),
      [
        [0, 1],
        [-1, 0],
        [0, -1],
        [1, 0],
      ],
    );
    assert.deepEqual(out.value.shoulders, [
      [E, 0, 0, 0, 0, 0],
      [E, 0, 0, 0, 0, 0],
      [E, 0, 0, 0, 0, 0],
      [E, 0, 0, 0, 0, 0],
    ]);
  });

  test("moves a guide across its support line by its touch offset", () => {
    const out = controls(
      [flat(1), flat(1), flat(1), flat(1)],
      [flat(E), flat(E), flat(E), flat(E)],
      [flat(0.5), flat(-0.25), flat(0), flat(0)],
      undefined,
    );
    assert.ok(out.success && out.value !== null);
    if (!out.success) return;
    assert.equal(out.value.points[0]![1][0], 0.5);
    assert.equal(out.value.points[1]![0][0], -0.25);
  });

  test("differentiates a split's tangent angle by the chain rule", () => {
    // angle = pi/2 + s: (cos, sin)' = (-sin, cos) and (cos, sin)'' = -(cos, sin).
    const angle: IAutoMovieViewSectionField.IStationJet = [Math.PI / 2, 1, 0];
    const out = controls(
      [flat(1), flat(1), flat(1), flat(1)],
      [flat(E), flat(E), flat(E), flat(E)],
      undefined,
      [[[flat(0.7), flat(0.7), angle, flat(0.3)]], [], [], []],
    );
    assert.ok(out.success && out.value !== null);
    if (!out.success) return;
    assert.equal(out.value.points.length, 5);
    assert.deepEqual(out.value.points[1], [
      [0.7, 0, 0, 0, 0, 0],
      [0.7, 0, 0, 0, 0, 0],
    ]);
    const [x, z] = out.value.tangents[1]!;
    const c: number = Math.cos(Math.PI / 2);
    assert.deepEqual(x, [c, -1, 0, -c, 0, 0]);
    assert.deepEqual(z, [1, c, 0, -1, 0, 0]);
    assert.deepEqual(out.value.shoulders[1], [0.3, 0, 0, 0, 0, 0]);
  });

  test("refuses a layout without four of each role", () => {
    assert.equal(
      controls([flat(1), flat(1), flat(1)], [flat(E), flat(E), flat(E), flat(E)], undefined, undefined)
        .success,
      false,
    );
    assert.equal(
      controls(
        [flat(1), flat(1), flat(1), flat(1)],
        [flat(E), flat(E), flat(E), flat(E)],
        undefined,
        [[[flat(1), flat(1), flat(1)]], [], [], []],
      ).success,
      false,
    );
  });
});
