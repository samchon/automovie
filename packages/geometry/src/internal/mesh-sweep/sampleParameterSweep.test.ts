import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSweepSection, IAutoMovieSweepSurface } from "@automovie/interface";

import { sampleParameterSweep } from "./sampleParameterSweep";
import type { IAutoMovieSampleParameterSweep } from "../../geometry/sweep/IAutoMovieSampleParameterSweep";

/** A sweep whose unscaled shape at (u, v) is (2 u + 1, v). */
function linear(reads: Array<[number, number]> = []): IAutoMovieSweepSurface {
  const surface: Pick<IAutoMovieSweepSurface, "shape"> = {
    shape: (u: number, v: number): IAutoMovieSweepSection.IPoint => {
      reads.push([u, v]);
      return { x: 2 * u + 1, y: v };
    },
  };
  return surface as IAutoMovieSweepSurface;
}

/** A frame buffer with the centre frame at 5: origin, x axis, y axis. */
function frames(): Float64Array {
  const buffer: Float64Array = new Float64Array(14);
  buffer.set([1, 2, 3, 0, 1, 0, 0, 0, 1], 5);
  return buffer;
}

function props(
  overrides: Partial<IAutoMovieSampleParameterSweep.IProps>,
): IAutoMovieSampleParameterSweep.IProps {
  const buffer: Float64Array = frames();
  return {
    surface: linear(),
    u: 0.5,
    v: 0.25,
    cell: [0, 0, 0, 0],
    frame: 5,
    scale: (): number => 7,
    readScale: (): number => 3,
    frames: (): Float64Array => buffer,
    ...overrides,
  };
}

function near(actual: number[], expected: number[], what: string): void {
  assert.ok(
    actual.every(
      (value: number, k: number): boolean =>
        Math.abs(value - expected[k]!) <= 1e-12,
    ),
    `${what}: ${actual}`,
  );
}

describe("sampleParameterSweep", () => {
  test("places a centre-only sample's scaled shape in the centre frame", () => {
    const slots: number[] = [];
    const write: (out: Float64Array, offset: number) => void =
      sampleParameterSweep(
        props({
          readScale: (slot: number): number => {
            slots.push(slot);
            return 3;
          },
        }),
      );
    const out: Float64Array = new Float64Array(4);
    write(out, 1);
    // Shape (2, 0.25) scaled by 3 is (6, 0.75): origin + 6 x + 0.75 y.
    near([...out], [0, 1, 8, 3.75], "centre");
    assert.deepEqual(slots, [7]);
  });

  test("averages the scaled shape over the cell's trapezoid stations", () => {
    // u stations 0.4, 0.5, 0.6 weigh 1/4, 1/2, 1/4, each scaled by 1 + u:
    // x = (1.8 * 1.4 + 2 * 2 * 1.5 + 2.2 * 1.6) / 4 = 3.01,
    // y = 0.25 * (1.4 + 2 * 1.5 + 1.6) / 4 = 0.375.
    const registered: number[] = [];
    const write: (out: Float64Array, offset: number) => void =
      sampleParameterSweep(
        props({
          cell: [0.2, 0.2, 0, 0],
          scale: (u: number): number => registered.push(u) - 1,
          readScale: (slot: number): number => 1 + registered[slot]!,
        }),
      );
    const out: Float64Array = new Float64Array(3);
    write(out, 0);
    near(registered, [0.4, 0.5, 0.6], "stations");
    near([...out], [1, 2 + 3.01, 3 + 0.375], "average");
  });

  test("averages v stations on the shape and clamps u stations to the spine", () => {
    const reads: Array<[number, number]> = [];
    const registered: number[] = [];
    const write: (out: Float64Array, offset: number) => void =
      sampleParameterSweep(
        props({
          surface: linear(reads),
          u: 0,
          cell: [0.2, 0, 0.1, 0.1],
          scale: (u: number): number => registered.push(u) - 1,
          readScale: (): number => 1,
        }),
      );
    assert.deepEqual(registered, [0, 0]);
    // Each u station reads v - 0.05, v and v + 0.05; the mean of a linear
    // shape is its centre, (1, 0.25).
    assert.equal(reads.length, 6);
    const out: Float64Array = new Float64Array(3);
    write(out, 0);
    near([...out], [1, 3, 3.25], "clamped");
  });

  test("reads the frame buffer anew on each write", () => {
    let buffer: Float64Array = frames();
    const write: (out: Float64Array, offset: number) => void =
      sampleParameterSweep(props({ frames: (): Float64Array => buffer }));
    const out: Float64Array = new Float64Array(3);
    buffer = frames();
    buffer.set([10, 20, 30], 5);
    write(out, 0);
    near([...out], [10, 26, 30.75], "moved");
  });

  test("refuses a nonpositive scale without writing", () => {
    const write: (out: Float64Array, offset: number) => void =
      sampleParameterSweep(props({ readScale: (): number => 0 }));
    const out: Float64Array = new Float64Array(3).fill(9);
    assert.throws(
      () => write(out, 0),
      /^Error: scaled parameter sweep sample is not representable$/,
    );
    assert.deepEqual([...out], [9, 9, 9]);
  });
});
