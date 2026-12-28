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
  test("a constant section axis needs no sampled transport, including after editing a bend", () => {
    const counts: number[] = [];
    for (const n of [4, 8]) {
      const transport = transportSweepSpine(n + 1, true);
      transport.normal.set([0, 0, 1]);
      for (const bend of [false, true]) {
        for (let i = 0; i <= n; ++i)
          transport.points.set([i, bend ? i % 2 : 0, 0], 3 * i);
        const sqrt = Math.sqrt;
        let reads = 0;
        try {
          Math.sqrt = (x) => {
            ++reads;
            return sqrt(x);
          };
          transport.update();
        } finally {
          Math.sqrt = sqrt;
        }
        counts.push(reads);
        for (const u of [0, 1 / 64, 0.43, 1]) {
          const frame = read(transport.frame, u, 12);
          near(frame.slice(0, 3), read(transport.point, u, 3), "origin");
          near(frame.slice(3, 6), [0, 0, 1], "carried axis");
          near(frame.slice(9), read(transport.tangent, u, 3), "tangent");
        }
        transport.points[5] = 1;
        transport.update();
        assert.notDeepEqual(read(transport.frame, 0, 12).slice(3, 6), [0, 0, 1]);
      }
    }
    // Chords, centripetal spacings including phantom ends, tangent and seed.
    assert.deepEqual(counts, [19, 19, 31, 31]);
  });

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

  test("goes on where the path turns back, with a square section and the first axis kept", () => {
    // An oblique fold off the origin, so that rounding has a say in it.
    const out: number[] = [2 / 7, 3 / 7, 6 / 7];
    const place = (along: number): number[] => out.map((x: number): number => 0.3 + x * along);
    const transport: IAutoMovieSweepTransport = transportSweepSpine(3, true);
    transport.points.set([place(0), place(1), place(0.5)].flat());
    // Across the path: 3 * 2 - 2 * 3 = 0.
    transport.normal.set([3, -2, 0]);
    const told = transport.updateChecked();
    assert.ok(told.success);
    assert.deepEqual(told.warnings?.map(({ path, severity }) => [path, severity]), [["$input.spine.points[1]", "warning"]]);
    near(read(transport.point, 2 / 3, 3), place(1), "tip");
    near(read(transport.tangent, 2 / 3, 3), out.map((x: number): number => -x), "tip tangent");
    const size: number = Math.sqrt(13);
    for (const [u, sign] of [[0, 1], [0.3, 1], [0.6, 1], [2 / 3, -1], [0.7, -1], [1, -1]] as const) {
      const frame: number[] = read(transport.frame, u, 12);
      near(frame.slice(3, 6), [3 / size, -2 / size, 0], `first axis ${u}`);
      near(frame.slice(9), out.map((x: number): number => sign * x), `tangent ${u}`);
    }
  });

  test("counts points that fall together once", () => {
    const plain: IAutoMovieSweepTransport = load([[0, 0, 0], [1, 0, 0], [1, 1, 0]], true);
    const doubled: IAutoMovieSweepTransport = transportSweepSpine(5, true);
    doubled.points.set([0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0]);
    doubled.normal.set([0, 0, 1]);
    const told = doubled.updateChecked();
    assert.ok(told.success);
    assert.deepEqual(told.warnings?.map(({ path }) => path), ["$input.spine.points[1]", "$input.spine.points[4]"]);
    assert.equal(doubled.length(), 2);
    for (const u of [0, 0.2, 0.5, 0.9, 1])
      near(read(doubled.frame, u, 12), read(plain.frame, u, 12), `frame ${u}`);
  });

  test("takes a first axis across the path where the normal runs along it", () => {
    const transport: IAutoMovieSweepTransport = transportSweepSpine(2, true);
    transport.points.set([0, 0, 0, 0, 0, 1]);
    for (const normal of [[0, 0, 4], [0, 0, 0]]) {
      transport.normal.set(normal);
      const told = transport.updateChecked();
      assert.ok(told.success);
      assert.equal(told.warnings?.[0]?.path, "$input.spine.normal");
      near(read(transport.frame, 0.5, 12), [0, 0, 0.5, 1, 0, 0, 0, 1, 0, 0, 0, 1], `${normal}`);
    }
  });

  test("refuses points that are all one place, and frames it lacks", () => {
    assert.throws(
      () => load([[0, 0, 0], [0, 0, 0]], false),
      /^Error: sweep spine points all coincide$/,
    );
    // The direction of the normal counts and not its length.
    near(read(load([[0, 0, 0], [0, 0, 1]], true, [1e-12, 0, 0]).frame, 0, 12).slice(3, 6), [1, 0, 0], "short normal");
    const bare: IAutoMovieSweepTransport = load([[0, 0, 0], [0, 0, 1]], false);
    assert.throws(
      () => bare.frame(0.5, new Float64Array(12), 0),
      /^Error: this spine transport carries no frames$/,
    );
  });
});
