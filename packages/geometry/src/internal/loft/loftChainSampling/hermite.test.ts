import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { hermite } from "./hermite";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

/** Two layers of one coefficient pair following `f` and its derivatives. */
function chainOf(
  f: (y: number) => number,
  df: (y: number) => number,
  ddf?: (y: number) => number,
): IAutoMovieLoftChain {
  const layer = (y: number): IAutoMovieLoftChain.ILayer => ({
    y,
    coefficients: [f(y), -f(y)],
    slopes: [df(y), -df(y)],
    ...(ddf === undefined ? {} : { curvatures: [ddf(y), -ddf(y)] }),
  });
  return {
    name: "hermite",
    basis: "spline",
    order: 1,
    rule: "polar",
    samples: 4,
    layers: [layer(0), layer(10)],
  };
}

function close(actual: number[], expected: number[]): void {
  actual.forEach((v: number, k: number): void =>
    assert.ok(Math.abs(v - expected[k]!) < 1e-12, `${v} vs ${expected[k]}`),
  );
}

describe("hermite", () => {
  test("returns layer values exactly at its layers", () => {
    const chain: IAutoMovieLoftChain = chainOf(
      (y: number): number => 3 + y * y,
      (y: number): number => 2 * y,
    );
    assert.deepEqual(hermite(chain, 0, false), [3, -3]);
    assert.deepEqual(hermite(chain, 10, false), [103, -103]);
  });

  test("reproduces a line and its slope by the cubic rule", () => {
    const chain: IAutoMovieLoftChain = chainOf(
      (y: number): number => 1 + 0.5 * y,
      (): number => 0.5,
    );
    close(hermite(chain, 2.5, false), [2.25, -2.25]);
    close(hermite(chain, 7, true), [0.5, -0.5]);
  });

  test("reproduces a quadratic and its derivative by the quintic rule with curvatures", () => {
    const chain: IAutoMovieLoftChain = chainOf(
      (y: number): number => 1 + 2 * y + 3 * y * y,
      (y: number): number => 2 + 6 * y,
      (): number => 6,
    );
    close(hermite(chain, 4, false), [57, -57]);
    close(hermite(chain, 4, true), [26, -26]);
  });

  test("blends flat cubic ends to their mean at the midpoint", () => {
    const chain: IAutoMovieLoftChain = chainOf(
      (y: number): number => (y === 0 ? 2 : 6),
      (): number => 0,
    );
    // h00 = h01 = 1/2 at u = 1/2 with zero slopes.
    assert.deepEqual(hermite(chain, 5, false), [4, -4]);
  });

  test("reads a picked row's own curvature for the quintic rule", () => {
    const chain: IAutoMovieLoftChain = chainOf(
      (): number => 0,
      (): number => 0,
    );
    for (const layer of chain.layers) {
      layer.lift = [layer.y * layer.y];
      layer.liftSlopes = [2 * layer.y];
      layer.liftCurvatures = [2];
    }
    const lift = (
      layer: IAutoMovieLoftChain.ILayer,
    ): [readonly number[], readonly number[]] => [layer.lift!, layer.liftSlopes!];
    close(hermite(chain, 3, false, lift), [9]);
    close(hermite(chain, 3, true, lift), [6]);
  });
});
