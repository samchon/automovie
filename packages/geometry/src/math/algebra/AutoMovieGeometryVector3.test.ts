import { AutoMovieGeometryVector3 } from "./AutoMovieGeometryVector3";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

describe("vector arithmetic", () => {
  test("keeps subnormal residuals after opposite overflowing sums cancel", () => {
    const h: number = Number.MAX_VALUE;
    const r: number = Number.MIN_VALUE;
    const points = [h, h, -h, -h, 5 * r].map((x: number) => ({ x, y: -x, z: h }));
    assert.deepEqual(AutoMovieGeometryVector3.mean(points), { x: r, y: -r, z: h });
  });

  test("computes components directly and gives each result its own record", () => {
    const left = AutoMovieGeometryVector3.create(1, 2, 3);
    const right = AutoMovieGeometryVector3.create(4, 5, 6);
    assert.deepEqual(AutoMovieGeometryVector3.add(left, right), { x: 5, y: 7, z: 9 });
    assert.deepEqual(AutoMovieGeometryVector3.subtract(right, left), { x: 3, y: 3, z: 3 });
    assert.deepEqual(AutoMovieGeometryVector3.scale(left, 2), { x: 2, y: 4, z: 6 });
    assert.equal(AutoMovieGeometryVector3.dot(left, right), 32);
    const step = { x: 2, y: -3, z: 4 };
    const expected = { x: 2, y: 0.5, z: 5 };
    const displaced = AutoMovieGeometryVector3.addScaled(left, step, 0.5);
    assert.deepEqual(displaced, expected);
    displaced.x = 999;
    assert.deepEqual(AutoMovieGeometryVector3.addScaled(left, step, 0.5), expected);
    const zero = { x: -0, y: -0, z: -0 };
    assert.deepEqual(AutoMovieGeometryVector3.addScaled(zero, zero, 1), zero);
  });

  test("writes the oriented cross product even when the output aliases any input", () => {
    const x = AutoMovieGeometryVector3.create(1, 0, 0);
    const y = AutoMovieGeometryVector3.create(0, 1, 0);
    near(AutoMovieGeometryVector3.cross(x, y), { x: 0, y: 0, z: 1 });
    near(AutoMovieGeometryVector3.cross(y, x), { x: 0, y: 0, z: -1 });
    for (const targetIndex of [0, 1, 2, 3]) {
      const values = [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 2, z: 3 },
        { x: 4, y: 6, z: 3 },
        { x: 1, y: 2, z: 5 },
      ] as const;
      const [separate, origin, first, second] = values.map((entry) => ({ ...entry }));
      const inputs = [separate!, origin!, first!, second!];
      AutoMovieGeometryVector3.crossDifferenceInto(inputs[targetIndex]!, origin!, first!, second!);
      near(inputs[targetIndex]!, { x: 8, y: -6, z: 0 });
      inputs.forEach((entry, index) => {
        if (index !== targetIndex) assert.deepEqual(entry, values[index]);
      });
    }
  });

  test("keeps length and normalization stable across binary64 extremes", () => {
    const origin = AutoMovieGeometryVector3.create();
    assert.equal(AutoMovieGeometryVector3.length(origin), 0);
    assert.deepEqual(AutoMovieGeometryVector3.normalize(origin), origin);
    assert.equal(AutoMovieGeometryVector3.distance({ x: 1, y: 2, z: 3 }, { x: 4, y: 6, z: 3 }), 5);
    for (const scale of [1e155, 1e-200]) {
      const vector = { x: 3 * scale, y: -4 * scale, z: 0 };
      near(AutoMovieGeometryVector3.normalize(vector), { x: 0.6, y: -0.8, z: 0 });
      assert.ok(Math.abs(AutoMovieGeometryVector3.length(vector) / scale - 5) <= 1e-12);
      assert.ok(Math.abs(AutoMovieGeometryVector3.distance(vector, origin) / scale - 5) <= 1e-12);
    }
    for (const component of [Number.MIN_VALUE, Number.MAX_VALUE]) {
      const length = 1 / Math.sqrt(3);
      near(AutoMovieGeometryVector3.normalize({ x: component, y: component, z: component }), {
        x: length, y: length, z: length,
      });
    }
    assert.equal(AutoMovieGeometryVector3.length({ x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0 }), Infinity);
    for (const size of [1e155, 1e-200, Number.MIN_VALUE, 2 ** -511, 2 ** 511]) {
      const axis = { x: 0, y: 0, z: size };
      near(AutoMovieGeometryVector3.normalize(axis), { x: 0, y: 0, z: 1 });
      assert.ok(Math.abs(AutoMovieGeometryVector3.length(axis) / size - 1) <= 1e-12, `length ${size}`);
    }
    // A power-of-two distance along one axis is exact at either exponent extreme.
    for (const exponent of [-600, -500, 500, 600])
      assert.equal(AutoMovieGeometryVector3.distance({ x: 2 ** exponent, y: 0, z: 0 }, origin), 2 ** exponent);
  });
});

describe("vector views", () => {
  test("preserves axis order and distinguishes adjacent component values", () => {
    const vector = { x: 1, y: 2, z: 3 };
    const copy = AutoMovieGeometryVector3.copy(vector);
    assert.notEqual(copy, vector);
    assert.equal(AutoMovieGeometryVector3.equals(vector, copy), true);
    assert.equal(AutoMovieGeometryVector3.equals(vector, { ...vector, z: 3 + 2 ** -51 }), false);
    assert.deepEqual(AutoMovieGeometryVector3.toTuple(vector), [1, 2, 3]);
    assert.deepEqual([0, 1, 2].map((axis) => AutoMovieGeometryVector3.component(vector, axis)), [1, 2, 3]);
    near(AutoMovieGeometryVector3.mean([{ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }, { x: 0, y: 6, z: 9 }]), vector);
  });

  test("projects onto the horizontal plane and traverses box corners with z fastest", () => {
    const raised = { x: 3, y: 7, z: 4 };
    const origin = { x: 0, y: 0, z: 0 };
    assert.deepEqual(AutoMovieGeometryVector3.horizontal(raised), { x: 3, y: 0, z: 4 });
    assert.equal(AutoMovieGeometryVector3.horizontalDistance(raised, origin), 5);
    assert.deepEqual(AutoMovieGeometryVector3.boxCorners(origin, { x: 1, y: 2, z: 3 }).map(AutoMovieGeometryVector3.toTuple), [
      [0, 0, 0], [0, 0, 3], [0, 2, 0], [0, 2, 3],
      [1, 0, 0], [1, 0, 3], [1, 2, 0], [1, 2, 3],
    ]);
  });

  test("interpolates and extrapolates from a snapshot on repeated and out-of-order reads", () => {
    const from = { x: 1, y: 2, z: 3 };
    const to = { x: 5, y: -2, z: 7 };
    const read = AutoMovieGeometryVector3.prepareLerp(from, to);
    assert.deepEqual(read(0), from);
    assert.deepEqual(read(1), to);
    from.x = 99;
    to.y = 88;
    assert.deepEqual(read(1.5), { x: 7, y: -4, z: 9 });
    const sample = read(0.25);
    assert.deepEqual(sample, { x: 2, y: 1, z: 4 });
    sample.x = 123;
    assert.deepEqual(read(-0.5), { x: -1, y: 4, z: 1 });
    assert.deepEqual(read(0.25), { x: 2, y: 1, z: 4 });
    // A new preparation reads the edited endpoints (99, 2, 3) and (5, 88, 7).
    assert.deepEqual(AutoMovieGeometryVector3.prepareLerp(from, to)(0.25), { x: 75.5, y: 23.5, z: 4 });
  });

  test("honors vector algebra, spherical bearings, angles, and tuple normalization across scales, axes, and degenerate inputs", () => {
    for (const s of [1e-3, 1, 1e3]) {
      const a: IAutoMovieVector3 = AutoMovieGeometryVector3.create(2 * s, -3 * s, 4 * s);
      const b: IAutoMovieVector3 = AutoMovieGeometryVector3.create(-5 * s, 1 * s, 2 * s);
      const sum: IAutoMovieVector3 = AutoMovieGeometryVector3.add(a, b);
      assert.ok(Math.abs(AutoMovieGeometryVector3.distance(AutoMovieGeometryVector3.subtract(sum, b), a)) <= 1e-11 * s);
      assert.ok(Math.abs(AutoMovieGeometryVector3.distance(AutoMovieGeometryVector3.addScaled(a, b, -2), AutoMovieGeometryVector3.add(a, AutoMovieGeometryVector3.scale(b, -2)))) <= 1e-11 * s);
      assert.equal(AutoMovieGeometryVector3.dot(a, b), AutoMovieGeometryVector3.dot(b, a));
      const c: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(a, b);
      assert.ok(Math.abs(AutoMovieGeometryVector3.dot(c, a)) <= 1e-10 * s * s * s);
      assert.ok(Math.abs(AutoMovieGeometryVector3.dot(c, b)) <= 1e-10 * s * s * s);
      assert.ok(Math.abs(AutoMovieGeometryVector3.horizontalDistance(a, b) - AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.horizontal(a), AutoMovieGeometryVector3.horizontal(b)))) <= 1e-11 * s);

      // Copy, tuple, component, equals, mean, boxCorners, prepareLerp across scales.
      assert.equal(AutoMovieGeometryVector3.equals(AutoMovieGeometryVector3.copy(a), a), true);
      assert.deepEqual(AutoMovieGeometryVector3.toTuple(a), [a.x, a.y, a.z]);
      assert.equal(AutoMovieGeometryVector3.component(a, 0), a.x);
      assert.equal(AutoMovieGeometryVector3.component(a, 1), a.y);
      assert.equal(AutoMovieGeometryVector3.component(a, 2), a.z);
      assert.equal(AutoMovieGeometryVector3.component(a, 9), a.z);
      assert.ok(Math.abs(AutoMovieGeometryVector3.distance(AutoMovieGeometryVector3.mean([a, b]), AutoMovieGeometryVector3.prepareLerp(a, b)(0.5))) <= 1e-11 * s);
      assert.equal(AutoMovieGeometryVector3.boxCorners(a, b).length, 8);

      // crossDifferenceInto across scales.
      const out: IAutoMovieVector3 = AutoMovieGeometryVector3.create();
      AutoMovieGeometryVector3.crossDifferenceInto(out, AutoMovieGeometryVector3.create(s, s, s), AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.create(s, s, s), a), AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.create(s, s, s), b));
      assert.ok(Math.abs(AutoMovieGeometryVector3.distance(out, c)) <= 1e-10 * s * s);

      // normalizeTuple across scales and zero input.
      const unitTuple = AutoMovieGeometryVector3.normalizeTuple([0, -3 * s, 4 * s]);
      assert.ok(Math.abs(unitTuple[0]) <= 1e-12);
      assert.ok(Math.abs(unitTuple[1] - -0.6) <= 1e-12);
      assert.ok(Math.abs(unitTuple[2] - 0.8) <= 1e-12);
    }
    assert.deepEqual(AutoMovieGeometryVector3.normalizeTuple([0, 0, 0]), [0, 0, 0]);
    const minUnit = AutoMovieGeometryVector3.normalizeTuple([Number.MIN_VALUE, Number.MIN_VALUE, Number.MIN_VALUE]);
    assert.ok(Math.abs(minUnit[0] - 1 / Math.sqrt(3)) <= 1e-12);

    // mean on empty list yields NaN components as contracted.
    const emptyMean: IAutoMovieVector3 = AutoMovieGeometryVector3.mean([]);
    assert.ok(Number.isNaN(emptyMean.x) && Number.isNaN(emptyMean.y) && Number.isNaN(emptyMean.z));

    // heading, fromHeading, elevation across quadrants, scales, and degenerate vertical/zero inputs.
    for (const deg of [-135, -90, 0, 45, 90, 180]) {
      const dir: IAutoMovieVector3 = AutoMovieGeometryVector3.fromHeading(deg);
      assert.ok(Math.abs(AutoMovieGeometryVector3.length(dir) - 1) <= 1e-12);
      assert.equal(dir.y, 0);
      assert.ok(Math.abs(AutoMovieGeometryVector3.heading(AutoMovieGeometryVector3.scale(dir, 50)) - deg) <= 1e-11);
      assert.ok(Math.abs(AutoMovieGeometryVector3.elevation(dir)) <= 1e-12);
    }
    assert.equal(AutoMovieGeometryVector3.heading(AutoMovieGeometryVector3.create(0, 5, 0)), 0);
    assert.equal(AutoMovieGeometryVector3.heading(AutoMovieGeometryVector3.create(0, 0, 0)), 0);
    assert.ok(Math.abs(AutoMovieGeometryVector3.elevation({ x: 0, y: 3, z: 0 }) - 90) <= 1e-12);
    assert.ok(Math.abs(AutoMovieGeometryVector3.elevation({ x: 0, y: -3, z: 0 }) - -90) <= 1e-12);
    assert.ok(Math.abs(AutoMovieGeometryVector3.elevation({ x: 3, y: 3, z: 0 }) - 45) <= 1e-12);
    assert.equal(AutoMovieGeometryVector3.elevation({ x: 0, y: 0, z: 0 }), 0);

    // angleBetween across parallel, orthogonal, antiparallel, scaled, and zero inputs.
    assert.ok(Math.abs(AutoMovieGeometryVector3.angleBetween({ x: 2, y: 0, z: 0 }, { x: 500, y: 0, z: 0 })) <= 1e-12);
    assert.ok(Math.abs(AutoMovieGeometryVector3.angleBetween({ x: 0, y: 3, z: 0 }, { x: 0, y: 0, z: -7 }) - Math.PI / 2) <= 1e-12);
    assert.ok(Math.abs(AutoMovieGeometryVector3.angleBetween({ x: 1, y: -2, z: 3 }, { x: -4, y: 8, z: -12 }) - Math.PI) <= 1e-12);
    assert.equal(AutoMovieGeometryVector3.angleBetween({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), 0);
  });

  test("preserves bearing bounds, extreme-scale stability, and single-read work bounds", () => {
    // heading lies in (-180, 180], including negative zero X on the -Z meridian.
    assert.equal(AutoMovieGeometryVector3.heading(AutoMovieGeometryVector3.create(-0, 0, -1)), 180);
    assert.equal(AutoMovieGeometryVector3.heading(AutoMovieGeometryVector3.create(0, 0, -1)), 180);
    for (const s of [2 ** -500, 2 ** 500]) {
      assert.ok(Math.abs(AutoMovieGeometryVector3.heading(AutoMovieGeometryVector3.create(s, 0, s)) - 45) <= 1e-12);
      assert.ok(Math.abs(AutoMovieGeometryVector3.elevation({ x: 3 * s, y: 4 * s, z: 0 }) - Math.atan2(4, 3) * 180 / Math.PI) <= 1e-12);
      assert.ok(Math.abs(AutoMovieGeometryVector3.horizontalDistance(AutoMovieGeometryVector3.create(3 * s, 9 * s, 0), AutoMovieGeometryVector3.create(0, -7 * s, 4 * s)) / s - 5) <= 1e-12);
      assert.ok(Math.abs(AutoMovieGeometryVector3.angleBetween({ x: s, y: 0, z: 0 }, { x: 0, y: s, z: 0 }) - Math.PI / 2) <= 1e-12);
      const tuple = AutoMovieGeometryVector3.normalizeTuple([3 * s, -4 * s, 0]);
      assert.ok(Math.abs(tuple[0] - 0.6) <= 1e-12 && Math.abs(tuple[1] + 0.8) <= 1e-12 && tuple[2] === 0);
    }
    for (const s of [1e-260, 1e260]) {
      assert.ok(Math.abs(AutoMovieGeometryVector3.angleBetween({ x: s, y: 0, z: 0 }, { x: s, y: s * 1e-8, z: 0 }) - 1e-8) <= 1e-15);
      assert.ok(Math.abs(AutoMovieGeometryVector3.angleBetween({ x: s, y: 0, z: 0 }, { x: -s, y: s * 1e-8, z: 0 }) - (Math.PI - 1e-8)) <= 1e-12);
    }
    assert.ok(Math.abs(AutoMovieGeometryVector3.elevation({ x: Number.MIN_VALUE, y: Number.MIN_VALUE, z: 0 }) - 45) <= 1e-12);
    assert.ok(Math.abs(AutoMovieGeometryVector3.elevation({ x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0 }) - 45) <= 1e-12);

    // horizontalDistance and heading skip reading y entirely; dot/cross/toTuple/crossDifferenceInto read inputs once.
    let yReads = 0;
    const watched = {
      x: 3,
      get y(): number { ++yReads; return 7; },
      z: 4,
    };
    assert.equal(AutoMovieGeometryVector3.horizontalDistance(watched, AutoMovieGeometryVector3.create(0, 99, 0)), 5);
    assert.ok(Math.abs(AutoMovieGeometryVector3.heading(watched) - Math.atan2(3, 4) * 180 / Math.PI) <= 1e-12);
    assert.equal(yReads, 0);

    let fromReads = 0;
    const fromWatched = {
      get x(): number { ++fromReads; return 1; },
      get y(): number { ++fromReads; return 2; },
      get z(): number { ++fromReads; return 3; },
    };
    const to = { x: 5, y: 6, z: 7 };
    const lerp = AutoMovieGeometryVector3.prepareLerp(fromWatched, to);
    assert.equal(fromReads, 3);
    for (let i = 0; i < 16; ++i) lerp(i / 15);
    assert.equal(fromReads, 3);

    // Edit-and-undo parity for direct stateless vector operations.
    const a = { x: 2, y: -3, z: 6 };
    const b = { x: -1, y: 4, z: 2 };
    const tuple0 = AutoMovieGeometryVector3.toTuple(a);
    const dot0 = AutoMovieGeometryVector3.dot(a, b);
    const cross0 = AutoMovieGeometryVector3.cross(a, b);
    const diff0 = AutoMovieGeometryVector3.create();
    AutoMovieGeometryVector3.crossDifferenceInto(diff0, { x: 1, y: 1, z: 1 }, a, b);
    a.x = 10;
    assert.notDeepEqual(AutoMovieGeometryVector3.toTuple(a), tuple0);
    assert.notEqual(AutoMovieGeometryVector3.dot(a, b), dot0);
    a.x = 2;
    assert.deepEqual(AutoMovieGeometryVector3.toTuple(a), tuple0);
    assert.equal(AutoMovieGeometryVector3.dot(a, b), dot0);
    assert.deepEqual(AutoMovieGeometryVector3.cross(a, b), cross0);
    const diff1 = AutoMovieGeometryVector3.create();
    AutoMovieGeometryVector3.crossDifferenceInto(diff1, { x: 1, y: 1, z: 1 }, a, b);
    assert.deepEqual(diff1, diff0);
  });
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `Incorrect ${axis} component.`);
}
