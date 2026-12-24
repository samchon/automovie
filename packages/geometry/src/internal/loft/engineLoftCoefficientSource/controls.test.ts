import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { controls } from "./controls";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftCoefficientSource } from "../../../geometry/loft/IAutoMovieLoftCoefficientSource";

const parameter: IAutoMovieLoftCoefficientSource.ISource["parameter"] = { type: "root", pole: -1, end: "bottom" };
const ends: IAutoMovieLoftCoefficientSource.IEnds = {
  bottom: { station: -1, value: [0], slope: [1], curvature: [0] },
};

/** Layers whose coefficient equals c = sqrt(s + 1), in its own coordinate. */
const chain: IAutoMovieLoftChain = {
  name: "column",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [0, 3].map(
    (y: number): IAutoMovieLoftChain.ILayer => ({
      y,
      coefficients: [Math.sqrt(y + 1)],
      slopes: [0],
      coefficientSource: { parameter, slopes: [1], curvatures: [0], ends },
    }),
  ),
  opposite: { end: "bottom", point: [0, -1, 0] },
};

/** The weighted sum over `[f_a, f'_a, f''_a, f''_b, f'_b, f_b]`. */
function apply(c: IAutoMovieLoftCoefficientSource.IControls, order: 0 | 1): number {
  const row: number[] = [c.a.value[0]!, c.a.slope[0]!, c.a.curvature![0]!, c.b.curvature![0]!, c.b.slope[0]!, c.b.value[0]!];
  return c.weights[order]!.reduce((sum: number, w: number, k: number): number => sum + w * row[k]!, 0);
}

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} vs ${expected}`);
}

describe("controls", () => {
  test("weighs the bracketing layers in the parameter coordinate", () => {
    // s = 0.5625 is c = 1.25, a quarter of the way from c = 1 to c = 2.
    const c: IAutoMovieLoftCoefficientSource.IControls = controls(chain, 0.5625)!;
    assert.deepEqual(c.a, { value: [1], slope: [1], curvature: [0] });
    assert.deepEqual(c.b, { value: [2], slope: [1], curvature: [0] });
    close(apply(c, 0), 1.25);
    close(apply(c, 1), 1);
    close(c.change![0], 0.4);
    close(c.change![1], -0.128);
  });

  test("weighs the cap span from the pole's end to the end layer", () => {
    // s = -0.75 is c = 0.5, halfway from the pole to the bottom layer.
    const c: IAutoMovieLoftCoefficientSource.IControls = controls(chain, -0.75)!;
    assert.deepEqual(c.a, ends.bottom);
    close(apply(c, 0), 0.5);
  });

  test("reads no controls past the pole, on an open end or without a source", () => {
    assert.equal(controls(chain, -2), null);
    assert.equal(controls(chain, 4), null);
    assert.equal(controls({ ...chain, opposite: undefined }, -0.75), null);
    const plain: IAutoMovieLoftChain = {
      ...chain,
      layers: chain.layers.map((layer) => ({ ...layer, coefficientSource: undefined })),
    };
    assert.equal(controls(plain, 1), null);
  });

  test("reads no controls across layers with different maps", () => {
    const mixed: IAutoMovieLoftChain = structuredClone(chain);
    mixed.layers[1]!.coefficientSource!.parameter = { type: "root", pole: -2, end: "bottom" };
    assert.equal(controls(mixed, 1), null);
  });

  test("refuses a pole end that differs from its map", () => {
    const stale: IAutoMovieLoftChain = structuredClone(chain);
    stale.layers[0]!.coefficientSource!.ends.bottom!.station = -0.5;
    assert.throws(() => controls(stale, -0.25), /coefficient pole endpoint differs from its parameter/);
  });
});
