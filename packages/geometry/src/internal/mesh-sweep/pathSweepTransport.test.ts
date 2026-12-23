import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSweepPath, IAutoMovieVector3 } from "@automovie/interface";

import { pathSweepTransport } from "./pathSweepTransport";
import type { IAutoMovieSweepTransport } from "../../geometry/sweep/IAutoMovieSweepTransport";

/** A transport writing `u` plus each slot's index into its output. */
function counting(): IAutoMovieSweepTransport {
  function write(
    base: number,
  ): (u: number, out: Float64Array, at: number) => void {
    return (u: number, out: Float64Array, at: number): void => {
      for (let k: number = 0; k < 12; ++k) out[at + k] = base + u + k;
    };
  }
  const transport: Pick<
    IAutoMovieSweepTransport,
    "length" | "point" | "tangent" | "frame"
  > = {
    length: (): number => 7,
    point: write(0),
    tangent: write(100),
    frame: write(200),
  };
  return transport as IAutoMovieSweepTransport;
}

describe("pathSweepTransport", () => {
  test("reads the length once and the point, tangent and frame slots", () => {
    const path: IAutoMovieSweepPath = pathSweepTransport(counting());
    assert.equal(path.length, 7);
    assert.deepEqual(path.point(0.5), { x: 0.5, y: 1.5, z: 2.5 });
    assert.deepEqual(path.tangent(0.25), { x: 100.25, y: 101.25, z: 102.25 });
    assert.deepEqual(path.frame(0), {
      origin: { x: 200, y: 201, z: 202 },
      x: { x: 203, y: 204, z: 205 },
      y: { x: 206, y: 207, z: 208 },
      normal: { x: 209, y: 210, z: 211 },
    });
  });

  test("returns values that a later read does not change", () => {
    const path: IAutoMovieSweepPath = pathSweepTransport(counting());
    const first: IAutoMovieVector3 = path.point(0);
    path.point(0.75);
    path.frame(0.5);
    assert.deepEqual(first, { x: 0, y: 1, z: 2 });
  });
});
