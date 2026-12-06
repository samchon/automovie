import type { IAutoMovieSolidZip } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidZipIncreasing } from "./solidZipIncreasing";

const close = (a: number[], b: number[]): boolean => a.length === b.length && a.every((x: number, k: number): boolean => Math.abs(x - b[k]!) < 1e-12);

describe("solidZipIncreasing", () => {
  test("reverses a clockwise sequence and starts it at the least reduced angle", () => {
    const s: IAutoMovieSolidZip.ISequence = { vertices: [10, 11, 12, 13], angles: [0, -Math.PI / 2, -Math.PI, (-3 * Math.PI) / 2] };
    const out: IAutoMovieSolidZip.ISequence = solidZipIncreasing(s);
    assert.deepEqual(out.vertices, [10, 13, 12, 11]);
    assert(close(out.angles, [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]), out.angles.join());
  });

  test("rotates a counterclockwise sequence to its least angle and unwraps the rest above it", () => {
    const out: IAutoMovieSolidZip.ISequence = solidZipIncreasing({ vertices: [1, 2, 3], angles: [2, 4, 0.5] });
    assert.deepEqual(out.vertices, [3, 1, 2]);
    assert(close(out.angles, [0.5, 2, 4]), out.angles.join());
    // Angles given past a turn reduce first.
    const shifted: IAutoMovieSolidZip.ISequence = solidZipIncreasing({ vertices: [1, 2, 3], angles: [2 + 2 * Math.PI, 4, 0.5 - 2 * Math.PI] });
    assert.deepEqual(shifted.vertices, [3, 1, 2]);
    assert(close(shifted.angles, [0.5, 2, 4]), shifted.angles.join());
  });
});
