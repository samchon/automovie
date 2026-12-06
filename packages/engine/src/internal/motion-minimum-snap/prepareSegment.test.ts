import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import type { ISpan } from "./ISpan";
import { prepareSegment } from "./prepareSegment";

describe("prepareSegment", () => {
  const v = (x: number): IAutoMovieVector3 => ({ x, y: 0, z: 0 });
  // x(t) = 3u² − 2u³ over two seconds, from its endpoint derivatives.
  const T: number = 2;
  const span: ISpan = { inverse: 1 / T, weight: 1, scales: [1, T, T * T, T * T * T], displacement: v(1) };
  const endpoints = [v(0), v(0), v(6 / 4), v(-12 / 8), v(1), v(0), v(-6 / 4), v(-12 / 8)];

  test("reads the cubic and its derivatives between the keys", () => {
    const read = prepareSegment(span, endpoints, 3, 5);
    assert.ok(read !== null);
    const state = read(4);
    assert.ok(nclose(state.position.x, 0.5, 1e-12));
    assert.ok(nclose(state.velocity.x, 0.75, 1e-12));
    assert.ok(nclose(state.acceleration.x, 0, 1e-12));
    assert.ok(nclose(state.jerk.x, -1.5, 1e-12));
    assert.ok(nclose(state.snap.x, 0, 1e-12));
  });

  test("returns the exact endpoint states at its start and end", () => {
    const read = prepareSegment(span, endpoints, 3, 5);
    assert.ok(read !== null);
    assert.deepEqual(read(3).position, v(0));
    assert.deepEqual(read(5).velocity, v(0));
    assert.deepEqual(read(5).acceleration, v(-1.5));
  });

  test("refuses coefficients that overflow", () => {
    const huge = endpoints.map((p: IAutoMovieVector3, i: number): IAutoMovieVector3 => (i === 2 ? v(Number.MAX_VALUE) : p));
    assert.equal(prepareSegment(span, huge, 0, 2), null);
  });
});
