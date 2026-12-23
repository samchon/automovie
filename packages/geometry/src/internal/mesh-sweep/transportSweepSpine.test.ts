import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { transportSweepSpine } from "./transportSweepSpine";
import type { IAutoMovieSweepTransport } from "../../geometry/sweep/IAutoMovieSweepTransport";

function load(
  points: number[][],
  frames: boolean,
  normal: number[] = [0, 0, 1],
): IAutoMovieSweepTransport {
  const transport: IAutoMovieSweepTransport = transportSweepSpine(
    points.length,
    frames,
  );
  transport.points.set(points.flat());
  transport.normal.set(normal);
  transport.update();
  return transport;
}

function read(
  write: (u: number, out: Float64Array, at: number) => void,
  u: number,
  size: number,
): number[] {
  const out: Float64Array = new Float64Array(size + 1);
  write(u, out, 1);
  return [...out.slice(1)];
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

describe("transportSweepSpine", () => {
  test("allocates the point, normal and end-direction buffers it reads on update", () => {
    const transport: IAutoMovieSweepTransport = transportSweepSpine(3, false);
    assert.equal(transport.count, 3);
    assert.deepEqual(
      [transport.points.length, transport.normal.length, transport.start.length, transport.end.length],
      [9, 3, 3, 3],
    );
    assert.throws(
      () => transportSweepSpine(1, false),
      /^Error: sweep spine needs at least two points$/,
    );
  });

  test("passes through each point at its chord-length share", () => {
    const transport: IAutoMovieSweepTransport = load(
      [
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
        [2, 1, 0],
      ],
      false,
    );
    assert.equal(transport.length(), 3);
    near(read(transport.point, 1 / 3, 3), [1, 0, 0], "point 1");
    near(read(transport.point, 2 / 3, 3), [1, 1, 0], "point 2");
    near(read(transport.point, 1, 3), [2, 1, 0], "end");
    // Inputs past the ends read the ends.
    near(read(transport.point, -1, 3), [0, 0, 0], "before");
    // The S-curve maps onto itself, reversed, by a half turn about (1, 0.5),
    // so its middle point is that centre.
    near(read(transport.point, 0.5, 3), [1, 0.5, 0], "middle");
  });

  test("rereads the points on each update", () => {
    const transport: IAutoMovieSweepTransport = load(
      [
        [0, 0, 0],
        [0, 0, 1],
      ],
      false,
    );
    transport.points.set([0, 0, 0, 0, 3, 4]);
    transport.update();
    assert.equal(transport.length(), 5);
    near(read(transport.tangent, 0.5, 3), [0, 0.6, 0.8], "tangent");
  });

  test("turns the start direction to an authored end tangent", () => {
    const transport: IAutoMovieSweepTransport = transportSweepSpine(2, false);
    transport.points.set([0, 0, 0, 1, 0, 0]);
    transport.start.set([0, 2, 0]);
    transport.update();
    near(read(transport.tangent, 0, 3), [0, 1, 0], "start");
    near(read(transport.point, 1, 3), [1, 0, 0], "end point");
  });

  test("frames a straight spine with the normal's part off the tangent", () => {
    const transport: IAutoMovieSweepTransport = load(
      [
        [0, 0, 0],
        [0, 0, 2],
      ],
      true,
      [3, 0, 5],
    );
    for (const u of [0, 0.3, 1 / 64, 1])
      near(
        read(transport.frame, u, 12),
        [0, 0, 2 * u, 1, 0, 0, 0, 1, 0, 0, 0, 1],
        `frame ${u}`,
      );
  });

  test("refuses coincident points, a reversal, a normal along the tangent and frames it lacks", () => {
    assert.throws(
      () => load([[0, 0, 0], [0, 0, 0]], false),
      /^Error: sweep spine points 0 and 1 coincide$/,
    );
    assert.throws(
      () => load([[0, 0, 0], [0, 0, 1], [0, 0, 0.5]], false),
      /^Error: sweep spine doubles back at point 1$/,
    );
    assert.throws(
      () => load([[0, 0, 0], [0, 0, 1]], true, [0, 0, 4]),
      /^Error: sweep spine normal must not be parallel to its first tangent$/,
    );
    const bare: IAutoMovieSweepTransport = load([[0, 0, 0], [0, 0, 1]], false);
    assert.throws(
      () => bare.frame(0.5, new Float64Array(12), 0),
      /^Error: this spine transport carries no frames$/,
    );
  });
});
