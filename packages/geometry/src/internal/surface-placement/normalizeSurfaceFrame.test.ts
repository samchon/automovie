import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSurfaceFrame, IAutoMovieOrientedPlane } from "@automovie/interface";
import { normalizeSurfaceFrame } from "./normalizeSurfaceFrame";

const v = (x: number, y: number, z: number) => ({ x, y, z });

describe("normalizeSurfaceFrame", () => {
  test("builds the right-handed frame whose x is the forward direction made tangent", () => {
    const frame: IAutoMovieOrientedPlane = normalizeSurfaceFrame({ origin: v(1, 2, 3), normal: v(0, 0, 5), forward: v(2, 0, 7) } as IAutoMovieSurfaceFrame);
    assert.deepEqual(frame, { origin: v(1, 2, 3), x: v(1, 0, 0), y: v(0, 1, 0), normal: v(0, 0, 1) });
  });

  test("copies the origin and refuses a forward direction along the normal", () => {
    const origin = v(0, 0, 0);
    const frame: IAutoMovieOrientedPlane = normalizeSurfaceFrame({ origin, normal: v(0, 1, 0), forward: v(0, 0, 1) } as IAutoMovieSurfaceFrame);
    assert.notEqual(frame.origin, origin);
    assert.deepEqual([frame.x, frame.y], [v(0, 0, 1), v(1, 0, 0)]);
    assert.throws(() => normalizeSurfaceFrame({ origin, normal: v(0, 0, 1), forward: v(0, 0, -2) } as IAutoMovieSurfaceFrame), /nonzero independent/);
  });

  // forward (4, 6, 8) less its part along the unit normal (0, 0.6, 0.8) leaves x = (1, 0, 0) and y = n × x.
  const REQUEST: IAutoMovieSurfaceFrame = { origin: v(3, -2, 5), forward: v(4, 6, 8), normal: v(0, 3, 4) };
  const basis = (frame: IAutoMovieOrientedPlane, x: number[], y: number[], n: number[]): void => {
    for (const [axis, expected] of [[frame.x, x], [frame.y, y], [frame.normal, n]] as const)
      assert.ok([axis.x, axis.y, axis.z].every((value: number, i: number): boolean => Math.abs(value - expected[i]!) <= 1e-6), `${JSON.stringify(frame)}`);
  };

  test("gives the same basis at any common scale of its directions and flips with the normal", () => {
    for (const k of [1e-300, 1, 1e300])
      basis(normalizeSurfaceFrame({ origin: REQUEST.origin, forward: v(4 * k, 6 * k, 8 * k), normal: v(0, 3 * k, 4 * k) }), [1, 0, 0], [0, 0.8, -0.6], [0, 0.6, 0.8]);
    basis(normalizeSurfaceFrame({ ...REQUEST, normal: v(0, -3, -4) }), [1, 0, 0], [0, -0.8, 0.6], [0, -0.6, -0.8]);
  });

  test("keeps a forward only a subnormal away from the normal", () => {
    for (const x of [1e-300, 1e-320]) basis(normalizeSurfaceFrame({ origin: REQUEST.origin, forward: v(x, 0, 1), normal: v(0, 0, 1) }), [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  });

  test("refuses a zero forward or normal and a forward along either side of the normal", () => {
    for (const frame of [
      { ...REQUEST, forward: v(0, 0, 0) },
      { ...REQUEST, normal: v(0, 0, 0) },
      { ...REQUEST, forward: v(0, 3, 4) },
      { ...REQUEST, forward: v(0, -6, -8) },
    ])
      assert.throws(() => normalizeSurfaceFrame(frame));
  });

  test("neither aliases its input nor remembers an earlier reading", () => {
    // The caller owns these vectors and may change them between readings.
    const origin = v(3, -2, 5);
    const forward = v(4, 6, 8);
    const normal = v(0, 3, 4);
    const request: IAutoMovieSurfaceFrame = { origin, forward, normal };
    const first: IAutoMovieOrientedPlane = normalizeSurfaceFrame(request);
    first.origin.x = 999;
    first.x.y = 999;
    first.normal.x = 999;
    assert.deepEqual([origin, forward, normal], [v(3, -2, 5), v(4, 6, 8), v(0, 3, 4)]);
    const retained: IAutoMovieOrientedPlane = normalizeSurfaceFrame(request);
    origin.y = 7;
    forward.x = -4;
    assert.deepEqual(retained.origin, v(3, -2, 5));
    basis(retained, [1, 0, 0], [0, 0.8, -0.6], [0, 0.6, 0.8]);
    const changed: IAutoMovieOrientedPlane = normalizeSurfaceFrame(request);
    assert.deepEqual(changed.origin, v(3, 7, 5));
    basis(changed, [-1, 0, 0], [0, -0.8, 0.6], [0, 0.6, 0.8]);
  });
});
