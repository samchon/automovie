import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSweep, IAutoMovieOrientedPlane, IAutoMovieSweepSurface } from "@automovie/interface";

import { preserveSweepVolume } from "./preserveSweepVolume";
import type { IAutoMovieSweepOrientation } from "../../geometry/sweep/IAutoMovieSweepOrientation";

/** A frame along z at height `z`, its plane level. */
function level(z: number): IAutoMovieOrientedPlane {
  return {
    origin: { x: 0, y: 0, z },
    x: { x: 1, y: 0, z: 0 },
    y: { x: 0, y: 1, z: 0 },
    normal: { x: 0, y: 0, z: 1 },
  };
}

function writeFrame(
  frame: IAutoMovieOrientedPlane,
  out: Float64Array,
  at: number,
): void {
  out.set(
    [frame.origin, frame.x, frame.y, frame.normal].flatMap(
      (v: { x: number; y: number; z: number }): number[] => [v.x, v.y, v.z],
    ),
    at,
  );
}

/** A unit-radius tube 2 m long with stations at 0, 0.5 and 1. */
function tube(): IAutoMovieSweepSurface {
  const surface: Pick<
    IAutoMovieSweepSurface,
    "sweep" | "profile" | "scale" | "frame"
  > = {
    sweep: {
      spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 2 }] },
      stations: [0, 0.5, 1].map(
        (at: number): IAutoMovieSweep.IStation =>
          ({ at }) as IAutoMovieSweep.IStation,
      ),
    } as IAutoMovieSweep,
    profile: (): number => 1,
    scale: (): number => 1,
    frame: (u: number): IAutoMovieOrientedPlane => level(2 * u),
  };
  return surface as IAutoMovieSweepSurface;
}

/** A posed orientation whose spine is `length` metres long. */
function posed(length: { value: number }): IAutoMovieSweepOrientation {
  const orientation: Pick<IAutoMovieSweepOrientation, "frame"> = {
    frame: (u: number, out: Float64Array, at: number): void =>
      writeFrame(level(length.value * u), out, at),
  };
  return orientation as IAutoMovieSweepOrientation;
}

describe("preserveSweepVolume", () => {
  test("keeps the authored scale when the pose keeps the rest volume", () => {
    const scales: Float64Array = new Float64Array(3);
    preserveSweepVolume({
      surface: tube(),
      orientation: posed({ value: 2 }),
      joints: [false, true, false],
      scaleU: [0, 0.5, 1],
      girth: Float64Array.from([1, 1, 1]),
      scales,
      deviation: 1e-6,
    })();
    assert.deepEqual([...scales], [1, 1, 1]);
  });

  test("swells the joint stations to restore the volume of a shortened pose", () => {
    const length: { value: number } = { value: 2 };
    const scales: Float64Array = new Float64Array(3);
    const write: () => number = preserveSweepVolume({
      surface: tube(),
      orientation: posed(length),
      joints: [false, true, false],
      scaleU: [0, 0.5, 1],
      girth: Float64Array.from([1, 1, 1]),
      scales,
      deviation: 1e-6,
    });
    // The writer reads the shared orientation at each call.
    length.value = 1;
    assert.equal(write(), 1);
    // The ends are not joints and keep scale 1; half the length needs twice
    // the mean area, and only the middle can supply it, so it passes sqrt 2.
    assert.equal(scales[0], 1);
    assert.equal(scales[2], 1);
    assert.ok(scales[1]! > Math.SQRT2, `${scales[1]}`);
  });

  test("writes the nearest scales and returns the share of the volume where no scale keeps it", () => {
    // Without a joint no scale moves, so half the length has half the volume.
    const scales: Float64Array = new Float64Array(3);
    const share: number = preserveSweepVolume({
      surface: tube(),
      orientation: posed({ value: 1 }),
      joints: [false, false, false],
      scaleU: [0, 0.5, 1],
      girth: Float64Array.from([1, 1, 1]),
      scales,
      deviation: 1e-6,
    })();
    assert.ok(Math.abs(share - 0.5) <= 1e-12, `${share}`);
    assert.deepEqual([...scales], [1, 1, 1]);
  });

  test("applies girth after settling and refuses a nonpositive result", () => {
    const scales: Float64Array = new Float64Array(3);
    preserveSweepVolume({
      surface: tube(),
      orientation: posed({ value: 2 }),
      joints: [false, true, false],
      scaleU: [0, 0.5, 1],
      girth: Float64Array.from([1, 1.5, 2]),
      scales,
      deviation: 1e-6,
    })();
    assert.deepEqual([...scales], [1, 1.5, 2]);
    const kept: Float64Array = Float64Array.from([7, 7, 7]);
    assert.throws(
      () =>
        preserveSweepVolume({
          surface: tube(),
          orientation: posed({ value: 2 }),
          joints: [false, true, false],
          scaleU: [0, 0.5, 1],
          girth: Float64Array.from([1, 0, 1]),
          scales: kept,
          deviation: 1e-6,
        })(),
      /^Error: posed sweep scale is not positive or overflows$/,
    );
    assert.deepEqual([...kept], [7, 7, 7]);
  });
});
