import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePreparedSurfaceFrame, IAutoMovieVector3 } from "@automovie/interface";

import { placeSurfaceFrame } from "./placeSurfaceFrame";

const v = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const plain = (point: IAutoMovieVector3): number[] => [point.x + 0, point.y + 0, point.z + 0];

// The triangle (0, 0, 0), (3, 0, 0), (0, 3, 0) prepared about its centroid (1, 1, 0).
const PREPARED: IAutoMoviePreparedSurfaceFrame = {
  frame: { origin: v(1, 1, 0), forward: v(1, 0, 0), normal: v(0, 0, 1) },
  offsets: [v(-1, -1, 0), v(2, -1, 0), v(-1, 2, 0)],
};

describe("placeSurfaceFrame", (): void => {
  test("returns the prepared points on their own frame", (): void => {
    assert.deepEqual(placeSurfaceFrame(PREPARED, PREPARED.frame).map(plain), [[0, 0, 0], [3, 0, 0], [0, 3, 0]]);
  });

  test("places the offsets on a moved and turned frame", (): void => {
    // Forward +y turns the side axis to -x.
    const placed = placeSurfaceFrame(PREPARED, { origin: v(10, 0, 0), forward: v(0, 2, 0), normal: v(0, 0, 3) });
    assert.deepEqual(placed.map(plain), [[11, -1, 0], [11, 2, 0], [8, -1, 0]]);
  });

  test("tilts the target forward into the target plane and keeps edge lengths and the centroid", (): void => {
    // Forward (0, 5, 9) against normal +z leaves +y as the frame's x and -x as its side axis.
    const target = { origin: v(10, 20, 30), forward: v(0, 5, 9), normal: v(0, 0, 3) };
    const near = (actual: number[], expected: number[]): void =>
      assert.ok(actual.every((value: number, i: number): boolean => Math.abs(value - expected[i]!) <= 1e-6), `${actual} vs ${expected}`);
    const placed: IAutoMovieVector3[] = placeSurfaceFrame(PREPARED, target);
    near(placed.flatMap(plain), [11, 19, 30, 11, 22, 30, 8, 19, 30]);
    const length = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    near([length(placed[0]!, placed[1]!), length(placed[0]!, placed[2]!), length(placed[1]!, placed[2]!)], [3, 3, Math.sqrt(18)]);
    near([(placed[0]!.x + placed[1]!.x + placed[2]!.x) / 3, (placed[0]!.y + placed[1]!.y + placed[2]!.y) / 3, (placed[0]!.z + placed[1]!.z + placed[2]!.z) / 3], [10, 20, 30]);
    placed[0]!.x = -999;
    near(placeSurfaceFrame(PREPARED, target).flatMap(plain), [11, 19, 30, 11, 22, 30, 8, 19, 30]);
  });

  test("places 1e-180 offsets on a frame whose directions are near 1e300", (): void => {
    const s: number = 1e-180;
    const tiny: IAutoMoviePreparedSurfaceFrame = {
      frame: { origin: v(s / 3, s / 3, 0), forward: v(1, 0, 0), normal: v(0, 0, 1) },
      offsets: [v(-s / 3, -s / 3, 0), v((2 * s) / 3, -s / 3, 0), v(-s / 3, (2 * s) / 3, 0)],
    };
    const placed: IAutoMovieVector3[] = placeSurfaceFrame(tiny, { origin: v(0, 0, 0), forward: v(1e288, 0, 1e300), normal: v(0, 0, 1e300) });
    const scaled: number[] = [placed[0]!.x, placed[0]!.y, placed[1]!.x, placed[2]!.y, placed[2]!.z].map((value: number): number => value / s);
    assert.ok([-1 / 3, -1 / 3, 2 / 3, 2 / 3, 0].every((expected: number, i: number): boolean => Math.abs(scaled[i]! - expected) <= 1e-6), `${scaled}`);
  });

  test("refuses a zero forward or normal and a forward along the normal", (): void => {
    for (const frame of [
      { origin: v(0, 0, 0), forward: v(0, 0, 0), normal: v(0, 0, 1) },
      { origin: v(0, 0, 0), forward: v(1, 0, 0), normal: v(0, 0, 0) },
      { origin: v(0, 0, 0), forward: v(0, 0, -2), normal: v(0, 0, 1) },
    ])
      assert.throws(() => placeSurfaceFrame(PREPARED, frame));
  });

  test("refuses a placement past binary64", (): void => {
    assert.throws(
      () => placeSurfaceFrame({ ...PREPARED, offsets: [v(1e308, 0, 0), v(0, 0, 0), v(0, 0, 0)] }, { origin: v(1e308, 0, 0), forward: v(1, 0, 0), normal: v(0, 0, 1) }),
      /^Error: Surface placement overflows its coordinates\.$/,
    );
  });
});
