import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHumanThinPlateSpline } from "./prepareHumanThinPlateSpline";

/** Eight landmarks spread through a unit cube, none four coplanar by chance. */
const SOURCE: number[][] = [
  [0, 0, 0],
  [1, 0.1, 0.2],
  [0.1, 1, 0.3],
  [0.2, 0.3, 1],
  [0.9, 0.8, 0.1],
  [0.7, 0.2, 0.9],
  [0.3, 0.9, 0.8],
  [0.6, 0.5, 0.4],
];

const near = (
  a: readonly number[],
  b: readonly number[],
  tolerance: number,
): boolean =>
  a.every((x: number, i: number): boolean => Math.abs(x - b[i]!) <= tolerance);

describe("prepareHumanThinPlateSpline", (): void => {
  test("identical landmark sets give the identity and a unit affine part", (): void => {
    const spline = prepareHumanThinPlateSpline(SOURCE, SOURCE);
    const point: number[] = [0.45, 0.35, 0.65];
    assert.ok(near(spline.map(point, [0, 0, 0]), point, 1e-12));
    assert.ok(near(spline.linear, [1, 0, 0, 0, 1, 0, 0, 0, 1], 1e-12));
  });

  test("an affine map of the landmarks is reproduced everywhere", (): void => {
    const affine = (p: readonly number[]): number[] => [
      2 * p[0]! + 0.3 * p[1]! + 1,
      -0.5 * p[0]! + 1.5 * p[1]! + 0.2 * p[2]! - 2,
      0.1 * p[0]! + 0.7 * p[2]! + 0.5,
    ];
    const spline = prepareHumanThinPlateSpline(SOURCE, SOURCE.map(affine));
    const point: number[] = [-0.4, 1.7, 0.25];
    assert.ok(near(spline.map(point, [0, 0, 0]), affine(point), 1e-9));
    assert.ok(
      near(spline.linear, [2, 0.3, 0, -0.5, 1.5, 0.2, 0.1, 0, 0.7], 1e-9),
    );
  });

  test("each landmark lands on its target", (): void => {
    const target: number[][] = SOURCE.map(
      (p: number[], i: number): number[] => [
        p[0]! + 0.05 * AutoMovieGeometryMath.sin(i),
        p[1]! + 0.04 * AutoMovieGeometryMath.cos(2 * i),
        p[2]! - 0.03 * i * i * 0.1,
      ],
    );
    const spline = prepareHumanThinPlateSpline(SOURCE, target);
    SOURCE.forEach((p: number[], i: number): void => {
      assert.ok(near(spline.map(p, [0, 0, 0]), target[i]!, 1e-9));
    });
  });

  test("the cubic kernel holds its landmarks and affine maps, and passes them without a point", (): void => {
    const target: number[][] = SOURCE.map((p: number[], i: number): number[] =>
      [p[0]! + 0.05 * AutoMovieGeometryMath.sin(i), p[1]! + 0.04 * AutoMovieGeometryMath.cos(2 * i), p[2]! - 0.003 * i * i]);
    /** Change of the slope of the map across a landmark over a step. */
    const bend = (power: 1 | 3, step: number): number => {
      const { map } = prepareHumanThinPlateSpline(SOURCE, target, power);
      const [x, y, z] = SOURCE[7]! as [number, number, number];
      const [before, at, after] = [-step, 0, step].map((by) => map([x + by, y, z], [0, 0, 0]));
      const delta = at!.map((value, axis) => before![axis]! + after![axis]! - 2 * value);
      return AutoMovieGeometryMath.hypot(delta[0]!, delta[1]!, delta[2]!) / step;
    };
    const cubic = prepareHumanThinPlateSpline(SOURCE, target, 3);
    SOURCE.forEach((p: number[], i: number): void => assert.ok(near(cubic.map(p, [0, 0, 0]), target[i]!, 1e-9)));
    const twice = prepareHumanThinPlateSpline(SOURCE, SOURCE.map((p) => p.map((value) => 2 * value - 1)), 3);
    assert.ok(near(twice.map([-0.4, 1.7, 0.25], [0, 0, 0]), [-1.8, 2.4, -0.5], 1e-9));
    // A smooth map turns ten times less over a step ten times shorter. A point keeps its turn.
    assert.ok(bend(3, 0.001) < 0.2 * bend(3, 0.01));
    assert.ok(bend(1, 0.001) > 0.8 * bend(1, 0.01));
  });

  test("solves the target images once and maps from the snapshot", (): void => {
    const images: number[][] = SOURCE.map(
      (p: number[], i: number): number[] => [
        p[0]! + 0.02 * i,
        p[1]! - 0.03 * AutoMovieGeometryMath.sin(i),
        p[2]! + 0.01 * i * i,
      ],
    );
    let reads: number = 0;
    // Each image coordinate behind a getter that counts its reads.
    const target: number[][] = images.map((image: number[]): number[] => {
      const point: number[] = [0, 0, 0];
      for (let c: number = 0; c < 3; ++c)
        Object.defineProperty(point, c, {
          get: (): number => {
            ++reads;
            return image[c]!;
          },
        });
      return point;
    });
    const spline = prepareHumanThinPlateSpline(SOURCE, target);
    // One right side per image axis reads each coordinate once.
    assert.equal(reads, 3 * SOURCE.length);
    const probes: number[][] = [
      [0.45, 0.35, 0.65],
      [-0.2, 0.9, 1.3],
      ...SOURCE,
    ];
    const expected: number[][] = probes.map((p: number[]): number[] =>
      spline.map(p, [0, 0, 0]),
    );
    for (const order of [
      [0, 1, 2, 3],
      [3, 2, 1, 0],
      [1, 5, 0, 9, 1, 2],
    ])
      for (const k of order)
        assert.ok(near(spline.map(probes[k]!, [0, 0, 0]), expected[k]!, 1e-15));
    assert.equal(reads, 3 * SOURCE.length);
    for (let i: number = 0; i < SOURCE.length; ++i)
      assert.ok(near(expected[i + 2]!, images[i]!, 1e-9));

    // Moving an image after preparation leaves the prepared spline alone;
    // a spline prepared on the moved image carries the landmark there.
    images[4]![1] = images[4]![1]! + 0.25;
    assert.ok(near(spline.map(SOURCE[4]!, [0, 0, 0]), expected[6]!, 1e-15));
    assert.equal(reads, 3 * SOURCE.length);
    const moved = prepareHumanThinPlateSpline(SOURCE, target);
    assert.ok(near(moved.map(SOURCE[4]!, [0, 0, 0]), images[4]!, 1e-9));
    assert.ok(!near(moved.map(SOURCE[4]!, [0, 0, 0]), expected[6]!, 1e-3));
  });

  test("snapshots the landmarks once and maps without reading them", (): void => {
    for (const n of [8, 16]) {
      let reads: number = 0;
      // Scattered landmarks, each coordinate behind a counting getter.
      const plain: number[][] = Array.from({ length: n }, (_: unknown, i: number): number[] => [
        AutoMovieGeometryMath.sin(1.7 * i + 0.3),
        AutoMovieGeometryMath.cos(2.3 * i + 0.1),
        AutoMovieGeometryMath.sin(0.9 * i * i + 1.1),
      ]);
      const source: number[][] = plain.map((coords: number[]): number[] => {
        const point: number[] = [0, 0, 0];
        for (let c: number = 0; c < 3; ++c)
          Object.defineProperty(point, c, {
            get: (): number => {
              ++reads;
              return coords[c]!;
            },
          });
        return point;
      });
      const target: number[][] = plain.map((p: number[], i: number): number[] => [
        p[0]! + 0.1,
        2 * p[1]!,
        p[2]! - 0.05 * i,
      ]);
      const spline = prepareHumanThinPlateSpline(source, target);
      assert.equal(reads, 3 * n, `${n} landmarks`);
      const probes: number[][] = [
        [0.1, 0.2, 0.3],
        [-0.7, 0.4, 0.05],
        [0.9, -0.6, -0.2],
      ];
      const expected: number[][] = probes.map((p: number[]): number[] =>
        spline.map(p, [0, 0, 0]),
      );
      for (const k of [0, 1, 2, 2, 1, 0, 1])
        assert.ok(near(spline.map(probes[k]!, [0, 0, 0]), expected[k]!, 1e-15));
      assert.equal(reads, 3 * n);

      // Moving a landmark after preparation leaves the prepared spline
      // alone; a spline prepared on the moved landmark carries it instead.
      const original: number[] = [...plain[4]!];
      plain[4]![2] = plain[4]![2]! + 0.5;
      assert.ok(near(spline.map(original, [0, 0, 0]), target[4]!, 1e-9));
      assert.ok(near(spline.map(probes[1]!, [0, 0, 0]), expected[1]!, 1e-15));
      assert.equal(reads, 3 * n);
      const moved = prepareHumanThinPlateSpline(source, target);
      assert.ok(near(moved.map(plain[4]!, [0, 0, 0]), target[4]!, 1e-9));
      assert.ok(!near(moved.map(original, [0, 0, 0]), target[4]!, 1e-3));
    }
  });

  test("reads a mapped point once per call however many landmarks, even in place", (): void => {
    for (const n of [8, 16]) {
      const source: number[][] = Array.from({ length: n }, (_: unknown, i: number): number[] => [
        AutoMovieGeometryMath.sin(1.7 * i + 0.3),
        AutoMovieGeometryMath.cos(2.3 * i + 0.1),
        AutoMovieGeometryMath.sin(0.9 * i * i + 1.1),
      ]);
      const target: number[][] = source.map((p: number[], i: number): number[] => [
        p[0]! - 0.2,
        p[1]! + 0.03 * i,
        1.5 * p[2]!,
      ]);
      const spline = prepareHumanThinPlateSpline(source, target);
      for (const coords of [
        [0.1, 0.2, 0.3],
        [-0.7, 0.4, 0.05],
      ]) {
        let reads: number = 0;
        const point: number[] = [0, 0, 0];
        for (let c: number = 0; c < 3; ++c)
          Object.defineProperty(point, c, {
            get: (): number => {
              ++reads;
              return coords[c]!;
            },
          });
        // Every landmark kernel shares one read of each coordinate.
        const expected: number[] = spline.map(point, [0, 0, 0]);
        assert.equal(reads, 3, `${n} landmarks`);
        assert.ok(near(expected, spline.map([...coords], [0, 0, 0]), 0));
        // Writing the image over its own point gives the same image.
        const inPlace: number[] = [...coords];
        assert.equal(spline.map(inPlace, inPlace), inPlace);
        assert.ok(near(inPlace, expected, 0));
      }
    }
  });

  test("keeps its map and affine part when the caller replaces, truncates or writes", (): void => {
    const source: number[][] = SOURCE.map((p: number[]): number[] => [...p]);
    const target: number[][] = SOURCE.map((p: number[], i: number): number[] => [
      1.2 * p[0]! + 0.1 * p[2]!,
      p[1]! - 0.04 * i,
      0.8 * p[2]! + 0.3,
    ]);
    const images: number[][] = target.map((p: number[]): number[] => [...p]);
    const spline = prepareHumanThinPlateSpline(source, target);
    const probe: number[] = [0.35, 0.55, 0.15];
    const image: number[] = spline.map(probe, [0, 0, 0]);
    const linear: number[] = [...spline.linear];

    // Replaced rows and a truncated landmark list change nothing prepared.
    source[2] = [5, 5, 5];
    target[3] = [-9, -9, -9];
    source.length = 4;
    target.length = 4;
    assert.ok(near(spline.map(probe, [0, 0, 0]), image, 0));
    SOURCE.forEach((p: number[], i: number): void => {
      assert.ok(near(spline.map(p, [0, 0, 0]), images[i]!, 1e-9));
    });

    // The affine part refuses writes, so no caller can alias another's.
    assert.throws((): void => {
      (spline.linear as number[])[0] = 7;
    }, TypeError);
    assert.ok(near(spline.linear, linear, 0));
    assert.ok(near(spline.map(probe, [0, 0, 0]), image, 0));
    const twin = prepareHumanThinPlateSpline(SOURCE, images);
    assert.notEqual(twin.linear, spline.linear);
    assert.ok(near(twin.linear, linear, 1e-12));
  });

  test("rejects a plane or unmatched rows before reading a target coordinate", (): void => {
    const plane = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]];
    let reads = 0;
    const images = plane.map((point) => new Proxy(point, {
      get(target, key) {
        if (key === "0" || key === "1" || key === "2") ++reads;
        return Reflect.get(target, key);
      },
    }));
    assert.throws(() => prepareHumanThinPlateSpline(plane, images), /degenerate/);
    assert.throws(() => prepareHumanThinPlateSpline(SOURCE, images), /pairs/);
    assert.equal(reads, 0);
    const pyramid = [...plane.slice(0, 3), [1, 1, 1]];
    const spline = prepareHumanThinPlateSpline(pyramid, images);
    assert.ok(near(spline.map([0.4, 0.3, 0.2], []), [0.4, 0.3, 0], 1e-12));
    assert.equal(reads, 12);
  });

  test("refuses fewer than four landmark pairs", (): void => {
    assert.throws(() =>
      prepareHumanThinPlateSpline(SOURCE.slice(0, 3), SOURCE.slice(0, 3)),
    );
  });
});
