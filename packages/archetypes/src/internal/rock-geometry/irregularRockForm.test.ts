import { AutoMovieEnginePhysicalHullFaces } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { irregularRockForm } from "./irregularRockForm";

const SEED: string = "8b3702c591f41a6d";
const DIAMETER: number = 0.5;
const TOLERANCE: number = 1e-10;

describe("Irregular rock form", (): void => {
  test("normalizes horizontal diameter and leaves a flat support facet", (): void => {
    const { cell } = irregularRockForm(SEED, DIAMETER);
    const bounds = (axis: keyof IAutoMovieVector3): readonly [number, number] => {
      const values: number[] = cell.points.map((point): number => point[axis]);
      return [Math.min(...values), Math.max(...values)];
    };
    const [left, right] = bounds("x");
    const [back, front] = bounds("z");
    near(left, -0.25);
    near(right, 0.25);
    near(back + front, 0);
    near(bounds("y")[0], 0);
    for (const a of cell.points)
      for (const b of cell.points)
        assert.ok(Math.hypot(a.x - b.x, a.z - b.z) <= DIAMETER + TOLERANCE);
    const hull = AutoMovieEnginePhysicalHullFaces.build(cell.points);
    const base = hull.faces.find((face) => Math.abs(face.offset) <= TOLERANCE && face.normal.y < -0.99);
    assert.ok(base && base.loop.length >= 3);
    for (const point of base.loop) near(point.y, 0);
  });

  test("locates the upper support and intersects the near side at half height", (): void => {
    const { cell, top, side } = irregularRockForm(SEED, DIAMETER);
    const highest: number = Math.max(...cell.points.map((point): number => point.y));
    near(top.y, highest);
    near(side.x, cell.centroid.x);
    near(side.y, highest / 2);
    assert.ok(side.z > cell.centroid.z);
    const hull = AutoMovieEnginePhysicalHullFaces.build(cell.points);
    const maxDistance: number = Math.max(...hull.faces.map(({ normal, offset }): number =>
      normal.x * side.x + normal.y * side.y + normal.z * side.z - offset,
    ));
    near(maxDistance, 0);
  });

  test("scales volume cubically and varies the outline with the seed", (): void => {
    const original = irregularRockForm(SEED, DIAMETER);
    const larger = irregularRockForm(SEED, 2 * DIAMETER);
    const other = irregularRockForm("8b3702c591f41a6e", DIAMETER);
    assert.ok(Math.abs(larger.cell.volume / original.cell.volume - 8) <= 128 * Number.EPSILON);
    assert.ok(Math.abs(other.top.y - original.top.y) > TOLERANCE);
  });
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= TOLERANCE, `Expected ${expected}, got ${actual}`);
}
