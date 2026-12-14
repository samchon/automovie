import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieTrack } from "@automovie/interface";

import { cubicHermiteValue } from "../../interpolation/interpolation/cubicHermiteValue";
import { prepareTrack } from "./prepareTrack";
import { prepareTrackClock } from "./prepareTrackClock";

function track(
  interpolation: IAutoMovieTrack["interpolation"],
  times: number[],
  values: number[],
  path: "translation" | "rotation" = "translation",
): IAutoMovieTrack {
  return { channel: { kind: "node", node: "n", path }, interpolation, times, values };
}

/** Values whose `slice` calls are counted, the copies a preparation makes. */
function counted(values: number[]): { values: number[]; slices: () => number } {
  let slices: number = 0;
  const proxy: number[] = new Proxy(values, {
    get(target: number[], key: string | symbol, receiver: unknown): unknown {
      if (key === "slice") ++slices;
      return Reflect.get(target, key, receiver);
    },
  });
  return { values: proxy, slices: () => slices };
}

describe("prepareTrack", () => {
  test("reads the stored linear key when the preceding difference loses it", () => {
    const times: number[] = [0, 1, 2];
    // Subtracting 2^55 from 1 rounds to -2^55 in binary64.
    const read: ReturnType<typeof prepareTrack> = prepareTrack(
      track("linear", times, [2 ** 55, 0, 0, 1, 0, 0, 3, 0, 0]),
      prepareTrackClock(times),
    );
    assert.ok(nclose(read(1, 0)[0]!, 1, 1e-15));
    assert.ok(nclose(read(1.5, 1)[0]!, 2, 1e-15));
  });

  test("preserves the authored quaternion sign at an exact interior key", () => {
    const times: number[] = [0, 1, 2];
    const read: ReturnType<typeof prepareTrack> = prepareTrack(
      track("linear", times, [0, 0, 0, 1, 0, 0, 0, -1, 0, 0, 0, 1], "rotation"),
      prepareTrackClock(times),
    );
    // The shortest arc holds the first direction until the stored key.
    assert.ok(nclose(read(0.5, 0)[3]!, 1, 1e-15));
    assert.ok(nclose(read(1, 0)[3]!, -1, 1e-15));
  });

  test("lerps a vector between keys and holds the ends", () => {
    const times: number[] = [0, 1, 3];
    const read = prepareTrack(
      track("linear", times, [0, 0, 0, 2, 4, 6, 2, 4, -6]),
      prepareTrackClock(times),
    );
    assert.deepEqual(read(0.25, 0), [0.5, 1, 1.5]);
    // Halfway through the second segment: 6 + (-12) * 0.5.
    assert.deepEqual(read(2, 1), [2, 4, 0]);
    assert.deepEqual(read(-1, 0), [0, 0, 0]);
    assert.deepEqual(read(5, 1), [2, 4, -6]);
  });

  test("evaluates a cubic spline by the glTF Hermite form at its value keys", () => {
    // Keys [in, value, out] per component; one component.
    const times: number[] = [0, 2];
    const read = prepareTrack(track("cubicspline", times, [9, 1, 0.5, -0.25, 3, 9]), undefined);
    assert.equal(read(0, 0)[0], 1);
    assert.equal(read(2, 0)[0], 3);
    assert.equal(read(0.5, 0)[0], cubicHermiteValue(1, 0.5, 3, -0.25, 2, 0.25));
  });

  test("holds a step key and gives an exact interior key to its later segment", () => {
    const times: number[] = [0, 1, 2];
    const read = prepareTrack(track("step", times, [1, 2, 3]), prepareTrackClock(times));
    assert.deepEqual(read(0.999, 0), [1]);
    assert.deepEqual(read(1, 0), [2]);
    assert.deepEqual(read(1.5, 1), [2]);
  });

  test("copies the track's values once, whatever its key count", () => {
    // Before #4700 a linear or cubic track sliced one key array per key: 240
    // copies here, plus 478 interval closures.
    const keys: number = 240;
    const times: number[] = Array.from({ length: keys }, (_, i: number): number => i / 24);
    for (const interpolation of ["linear", "cubicspline", "step"] as const) {
      const width: number = interpolation === "cubicspline" ? 9 : 3;
      const source = counted(Array.from({ length: keys * width }, (_, i: number): number => i));
      const read = prepareTrack(track(interpolation, times, source.values), prepareTrackClock(times));
      assert.equal(source.slices(), 1, interpolation);
      read(5.01, 120);
      assert.equal(source.slices(), 1, interpolation);
    }
  });

  test("owns its values and returns a fresh array per read", () => {
    const values: number[] = [0, 10];
    const read = prepareTrack(track("linear", [0, 1], values), undefined);
    values[1] = -99;
    const first: number[] = read(0.5, 0);
    assert.deepEqual(first, [5]);
    first[0] = 42;
    assert.deepEqual(read(0.5, 0), [5]);
    assert.deepEqual(read(1, 0), [10]);
  });

  test("renormalizes an interpolated cubic rotation and keeps a lone key", () => {
    const read = prepareTrack(
      track(
        "cubicspline",
        [0, 1],
        [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
        "rotation",
      ),
      undefined,
    );
    const q: number[] = read(0.5, 0);
    assert.ok(Math.abs(Math.hypot(...q) - 1) < 1e-15);
    const lone = prepareTrack(track("linear", [0.5], [1, 2, 3]), undefined);
    assert.deepEqual(lone(0, 0), [1, 2, 3]);
    assert.deepEqual(lone(9, 0), [1, 2, 3]);
  });
});
