import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { transportSweepSpine } from "./transportSweepSpine";
import type { IAutoMovieSweepTransport } from "../../geometry/sweep/IAutoMovieSweepTransport";

function load(
  points: number[][],
  frames: boolean | "start",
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

function dot(a: readonly number[], b: readonly number[]): number {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

/** Carry an axis by the least turn from each unit direction to the next. */
function carry(axis: number[], directions: readonly number[][]): number[][] {
  let before: number[] = directions[0]!;
  return directions.map((next: number[]): number[] => {
    const share: number = dot(axis, next) / (1 + dot(before, next));
    axis = axis.map((x: number, k: number): number => x - share * (before[k]! + next[k]!));
    before = next;
    return axis;
  });
}

/** The angle between two unit axes in radians. */
function angle(a: readonly number[], b: readonly number[]): number {
  return 2 * Math.asin(Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) / 2);
}

/** Points of one turn of a helix about Z, whose height grows by `rise` per radian. */
function helix(radius: number, rise: number, segments: number): number[][] {
  return Array.from({ length: segments + 1 }, (_: unknown, i: number): number[] => {
    const turn: number = (2 * Math.PI * i) / segments;
    return [radius * Math.cos(turn), radius * Math.sin(turn), rise * turn];
  });
}

/** Count the square roots that some work takes. */
function countRoots(work: () => void): number {
  const sqrt = Math.sqrt;
  let roots: number = 0;
  try {
    Math.sqrt = (x: number): number => {
      ++roots;
      return sqrt(x);
    };
    work();
  } finally {
    Math.sqrt = sqrt;
  }
  return roots;
}

/** Radii and rises per radian from a flat coil to a steep one, over a hundredfold size. */
const HELICES: readonly (readonly [radius: number, rise: number])[] = [
  [1, 0.25],
  [0.05, 0.05],
  [2, 6],
];

describe("transportSweepSpine", () => {
  test("reads the point and tangent inside unequal chords at three scales", () => {
    // Chords of lengths 1 and 4 give centripetal times 0, 1 and 3. The
    // quadratic through the three points has velocity (2/3, 2/3) at time 1.
    // The first cubic adds (1,-2)t²(1-t)/3 to its chord, the second adds
    // (4,-8)t(1-t)²/3. At their middles the velocities are parallel to
    // (13,-2) and (-1,14), respectively.
    for (const size of [1e-150, 1, 1e150]) {
      const transport = load([[0, 0, 0], [size, 0, 0], [size, 4 * size, 0]], false);
      assert.ok(Math.abs(transport.length() / size - 5) <= 1e-12);
      for (const [share, x, y, dx, dy] of [
        [0.1, 13 / 24, -1 / 12, 13, -2],
        [0.6, 7 / 6, 5 / 3, -1, 14],
      ] as const) {
        const speed: number = Math.hypot(dx, dy);
        near(read(transport.point, share, 3).map((v) => v / size), [x, y, 0], "point");
        near(read(transport.tangent, share, 3), [dx / speed, dy / speed, 0], "direction");
      }
    }
  });

  test("restores a frame after clearing end directions, undoing a normal edit and rejecting a path", () => {
    const points: number[][] = [[0, 0, 0], [1, 0, 0], [1, 4, 0]];
    const transport = load(points, true);
    const fresh = load(points, true);
    transport.start.set([0, 1, 0]);
    transport.end.set([1, 0, 0]);
    transport.normal.set([1, 0, 0]);
    assert.deepEqual(transport.updateChecked(), { success: true, value: null });
    near(read(transport.frame, 0, 12).slice(3, 6), [1, 0, 0], "edited axis");
    near(read(transport.tangent, 1, 3), [1, 0, 0], "edited arrival");
    transport.points.fill(0);
    assert.equal(transport.updateChecked().success, false);
    assert.equal(transport.length(), 5);
    transport.points.set(points.flat());
    transport.start.fill(0);
    transport.end.fill(0);
    transport.normal.set([0, 0, 1]);
    assert.deepEqual(transport.updateChecked(), { success: true, value: null });
    for (const share of [1, 0, 0.2, 0.83])
      assert.deepEqual(read(transport.frame, share, 12), read(fresh.frame, share, 12));
  });

  test("keeps the section axis of a helix within the twist budget of a much finer transport", () => {
    const budget: number = Math.PI / 3600;
    const fine: number = 4096;
    for (const [radius, rise] of HELICES) {
      const size: number = Math.hypot(radius, rise);
      const s: number = radius / size;
      const c: number = rise / size;
      // The reference method first meets the closed form of the helix itself. An axis without
      // twist turns by -c radians per radian against the normal N and the binormal B.
      const directions: number[][] = Array.from({ length: fine + 1 }, (_: unknown, i: number): number[] => {
        const turn: number = (2 * Math.PI * i) / fine;
        return [-s * Math.sin(turn), s * Math.cos(turn), c];
      });
      const end: number = -2 * Math.PI * c;
      // At the end of the turn N is (-1, 0, 0) and B is (0, -c, s).
      const closed: number[] = [-Math.cos(end), -c * Math.sin(end), s * Math.sin(end)];
      assert.ok(angle(carry([-1, 0, 0], directions).at(-1)!, closed) <= budget / 100);

      const transport: IAutoMovieSweepTransport = load(helix(radius, rise, 8), true, [1, 0, 0]);
      const axes = (steps: number): number[][] =>
        carry(
          read(transport.frame, 0, 12).slice(3, 6),
          Array.from({ length: steps + 1 }, (_: unknown, i: number): number[] =>
            read(transport.tangent, i / steps, 3),
          ),
        );
      const reference: number[][] = axes(fine);
      for (let i: number = 0; i <= fine; i += 32) {
        const twist: number = angle(read(transport.frame, i / fine, 12).slice(3, 6), reference[i]!);
        assert.ok(twist <= budget, `helix ${radius}, ${rise} at ${i / fine}: ${twist}`);
      }
      // Two steps per segment of the same reference method twist too much.
      assert.ok(angle(axes(16).at(-1)!, reference.at(-1)!) > budget);
    }
  });

  test("carries a smooth path in less work than 64 directions per segment", () => {
    for (const [radius, rise] of HELICES) {
      const transport: IAutoMovieSweepTransport = load(helix(radius, rise, 8), true, [1, 0, 0]);
      const dense: number = countRoots((): void => {
        for (let i: number = 1; i <= 8 * 64; ++i) read(transport.tangent, i / (8 * 64), 3);
      });
      const taken: number = countRoots((): void => transport.update());
      assert.ok(taken < dense, `helix ${radius}, ${rise}: ${taken} square roots against ${dense}`);
    }
  });

  test("carries the frame of the start alone where nothing else is asked", () => {
    const points: number[][] = helix(1, 0.25, 8);
    const full: IAutoMovieSweepTransport = load(points, true, [1, 0, 0]);
    const start: IAutoMovieSweepTransport = load(points, "start", [1, 0, 0]);
    for (const u of [-1, 0]) assert.deepEqual(read(start.frame, u, 12), read(full.frame, 0, 12));
    for (const u of [0, 0.3, 1]) {
      assert.deepEqual(read(start.point, u, 3), read(full.point, u, 3));
      assert.deepEqual(read(start.tangent, u, 3), read(full.tangent, u, 3));
    }
    for (const u of [Number.MIN_VALUE, 0.5, 1])
      assert.throws(
        () => start.frame(u, new Float64Array(12), 0),
        /^Error: this spine transport carries its start frame alone$/,
      );
  });

  test("a constant section axis needs no sampled transport, including after editing a bend", () => {
    for (const n of [4, 8]) {
      // A length and a spacing per chord, the first tangent, and the normal with its share across it.
      const most: number = 2 * n + 3;
      const transport = transportSweepSpine(n + 1, true);
      transport.normal.set([0, 0, 1]);
      for (const bend of [false, true]) {
        for (let i = 0; i <= n; ++i)
          transport.points.set([i, bend ? i % 2 : 0, 0], 3 * i);
        const roots: number = countRoots((): void => transport.update());
        assert.ok(roots <= most, `${n} segments: ${roots} square roots`);
        for (const u of [0, 1 / 64, 0.43, 1]) {
          const frame = read(transport.frame, u, 12);
          near(frame.slice(0, 3), read(transport.point, u, 3), "origin");
          near(frame.slice(3, 6), [0, 0, 1], "carried axis");
          near(frame.slice(9), read(transport.tangent, u, 3), "tangent");
        }
        // A path that leaves the plane has to carry its axis and exceeds that bound.
        transport.points[5] = 1;
        assert.ok(countRoots((): void => transport.update()) > most);
        assert.notDeepEqual(read(transport.frame, 0, 12).slice(3, 6), [0, 0, 1]);
      }
    }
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
