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
        p[0]! + 0.05 * Math.sin(i),
        p[1]! + 0.04 * Math.cos(2 * i),
        p[2]! - 0.03 * i * i * 0.1,
      ],
    );
    const spline = prepareHumanThinPlateSpline(SOURCE, target);
    SOURCE.forEach((p: number[], i: number): void => {
      assert.ok(near(spline.map(p, [0, 0, 0]), target[i]!, 1e-9));
    });
  });

  test("solves the target images once and maps from the snapshot", (): void => {
    const images: number[][] = SOURCE.map(
      (p: number[], i: number): number[] => [
        p[0]! + 0.02 * i,
        p[1]! - 0.03 * Math.sin(i),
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

  test("refuses fewer than four landmark pairs", (): void => {
    assert.throws(() =>
      prepareHumanThinPlateSpline(SOURCE.slice(0, 3), SOURCE.slice(0, 3)),
    );
  });
});
