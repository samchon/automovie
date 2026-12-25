import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieOrientedPlane,
  IAutoMovieSweepSurface,
} from "@automovie/interface";

import { measureSweepVolumeChanges } from "./measureSweepVolumeChanges";

describe("measureSweepVolumeChanges", () => {
  test("reads frames at 801 half steps and writes each step's changes", () => {
    const reads: number[] = [];
    // The origin follows z = u^2 and the x axis tilts by u along z.
    const surface: Pick<IAutoMovieSweepSurface, "frame"> = {
      frame: (u: number): IAutoMovieOrientedPlane => {
        reads.push(u);
        return {
          origin: { x: 0, y: 0, z: u * u },
          x: { x: 1, y: 0, z: u },
          y: { x: 0, y: 1, z: 0 },
          normal: { x: 0, y: 0, z: 1 },
        };
      },
    };
    const changes: Float64Array = measureSweepVolumeChanges(
      surface as IAutoMovieSweepSurface,
      400,
    );
    assert.equal(reads.length, 801);
    assert.deepEqual([reads[0], reads[400], reads[800]], [0, 0.5, 1]);
    assert.equal(changes.length, 1200);
    for (const i of [0, 123, 399]) {
      const a: number = i / 400;
      const b: number = (i + 1) / 400;
      assert.ok(
        Math.abs(changes[3 * i]! - (b * b - a * a)) <= 1e-15,
        `origin ${i}`,
      );
      assert.ok(Math.abs(changes[3 * i + 1]! - 1 / 400) <= 1e-15, `x ${i}`);
      assert.equal(changes[3 * i + 2], 0, `y ${i}`);
    }
  });
});
