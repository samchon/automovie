import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

const slopes: number[] = [0.1, 0.1, 0.1, 0.1, 0, 0, 0, 0];
const chain: IAutoMovieLoftChain = {
  name: "column",
  basis: "spline",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [
    { y: 0, coefficients: [3, 1, -1, 1, 3, 5, 3, 1], slopes },
    { y: 10, coefficients: [4, 2, 0, 2, 3, 5, 3, 1], slopes },
  ],
};

function close(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, index: number): void => {
    assert.ok(Math.abs(value - expected[index]!) <= 1e-12, `component ${index}: ${value}`);
  });
}

describe("AutoMovieEngineLoftChain", () => {
  test("reads the linear Hermite segment through its last station", () => {
    close(AutoMovieEngineLoftChain.coefficients(chain, 2.5), [3.25, 1.25, -0.75, 1.25, 3, 5, 3, 1]);
    close(AutoMovieEngineLoftChain.derivative(chain, 2.5), slopes);
    assert.deepEqual(AutoMovieEngineLoftChain.bracket(chain, 2.5), [0, 1]);
    assert.deepEqual(AutoMovieEngineLoftChain.bracket(chain, 10), [0, 1]);
    assert.throws(() => AutoMovieEngineLoftChain.coefficients(chain, 11));
  });

  test("projects the ring and its centroid through a horizontal frame", () => {
    assert.deepEqual(AutoMovieEngineLoftChain.frame(chain, 2.5), {
      origin: [0, 2.5, 0], u: [1, 0, 0], v: [0, 0, 1],
    });
    close(AutoMovieEngineLoftChain.axis(chain, 2.5), [1.25, 2.5, 3]);
    assert.deepEqual(AutoMovieEngineLoftChain.local(chain, 2.5, [[4, 2.5, 3]]), [[4, 3]]);
    const [front, back] = AutoMovieEngineLoftChain.ring(chain, 2.5, [0, Math.PI]);
    close(front!, [1.25 + 4 / 3, 2.5, 3]);
    close(back!, [1.25 - 4 / 3, 2.5, 3]);
    assert.equal(AutoMovieEngineLoftChain.lift(chain, 2.5), null);
  });

  test("reads a spline knot and its angular tangent", () => {
    // At phase zero the three knot weights are 1/6, 2/3 and 1/6.
    close(AutoMovieEngineLoftChain.section(chain, chain.layers[0]!.coefficients, 0), [
      7 / 3, 3, 0, 4 / Math.PI,
    ]);
  });

  test("closes only the pole's end and retains the end-layer stations", () => {
    const capped: IAutoMovieLoftChain = { ...chain, pole: { end: "top", point: [0, 11, 0] } };
    assert.equal(AutoMovieEngineLoftChain.closed(capped, "top"), true);
    assert.equal(AutoMovieEngineLoftChain.closed(capped, "bottom"), false);
    assert.equal(AutoMovieEngineLoftChain.station(capped, "bottom"), 0);
    assert.equal(AutoMovieEngineLoftChain.station(capped, "top"), 10);
  });
});
