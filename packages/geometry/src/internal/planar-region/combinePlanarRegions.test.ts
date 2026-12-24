import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePlanarRegion, IAutoMovieVector2 } from "@automovie/interface";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { combinePlanarRegions } from "./combinePlanarRegions";
import { subtractPlanarRegions } from "./subtractPlanarRegions";
import { triangulateRegion } from "./triangulateRegion";

const box = (x: number, y: number, width: number, height: number): IAutoMoviePlanarRegion => ({
  outer: [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }],
});
const area = (regions: readonly IAutoMoviePlanarRegion[]): number =>
  regions.reduce((sum: number, { outer, holes }: IAutoMoviePlanarRegion): number =>
    (holes ?? []).reduce((rest: number, hole: readonly IAutoMovieVector2[]): number => rest - Math.abs(measurePlanarArea(hole)), sum + Math.abs(measurePlanarArea(outer))), 0);
const combine = (...input: Parameters<typeof combinePlanarRegions>): IAutoMoviePlanarRegion[] => {
  const result = combinePlanarRegions(...input);
  assert.ok(result.success);
  for (const { outer, holes } of result.value) {
    const cut = triangulateRegion(outer, holes ?? [], "part");
    assert.ok(cut.success && Math.abs(cut.value.area - area([{ outer, holes }])) <= 1e-12);
  }
  return result.value;
};
const shape = (regions: readonly IAutoMoviePlanarRegion[]): number[][] =>
  regions.map(({ outer, holes }: IAutoMoviePlanarRegion): number[] => [outer.length, ...(holes ?? []).map((hole: readonly IAutoMovieVector2[]): number => hole.length)]);

describe("combinePlanarRegions", () => {
  test("joins, intersects and subtracts two overlapping boxes", () => {
    const [a, b]: IAutoMoviePlanarRegion[] = [box(0, 0, 2, 2), box(1, 1, 2, 2)];
    for (const [rule, corners, size] of [["union", 8, 7], ["intersection", 4, 1], ["difference", 6, 3]] as const) {
      const value: IAutoMoviePlanarRegion[] = combine([a!], [b!], rule);
      assert.deepEqual(shape(value), [[corners]]);
      assert.equal(area(value), size);
    }
  });
  test("cuts openings that touch the edge, each other or overlap", () => {
    const wall: IAutoMoviePlanarRegion = box(0, 0, 10, 3);
    // A door on the floor, two windows side by side, and one across them.
    const value: IAutoMoviePlanarRegion[] = combine([wall], [box(1, 0, 1, 2), box(4, 1, 1, 1), box(5, 1, 1, 1), box(4.5, 1.5, 1, 1)], "difference");
    assert.deepEqual(shape(value), [[8, 8]]);
    assert.ok(Math.abs(area(value) - (30 - 2 - 2.5)) <= 1e-12);
    // An opening over the full height leaves two walls.
    assert.deepEqual(shape(combine([wall], [box(4, 0, 1, 3)], "difference")), [[4], [4]]);
    // One over everything leaves nothing.
    assert.deepEqual(combine([wall], [box(-1, -1, 12, 5)], "difference"), []);
  });
  test("cuts an opening of any outline out of a gable", () => {
    const gable: IAutoMoviePlanarRegion = { outer: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 2, y: 5 }, { x: 0, y: 3 }] };
    const sides: number = 32;
    const round: IAutoMovieVector2[] = Array.from({ length: sides }, (_: unknown, i: number): IAutoMovieVector2 => ({ x: 2 + 0.5 * Math.cos((2 * Math.PI * i) / sides), y: 3 + 0.5 * Math.sin((2 * Math.PI * i) / sides) }));
    const result = subtractPlanarRegions(gable, [{ outer: round }]);
    assert.ok(result.success);
    assert.deepEqual(shape(result.value), [[5, sides]]);
    assert.ok(Math.abs(area(result.value) - (16 - (sides / 2) * 0.25 * Math.sin((2 * Math.PI) / sides))) <= 1e-12);
  });
  test("warns of openings that share an area and of none that touch", () => {
    const wall: IAutoMoviePlanarRegion = box(0, 0, 10, 3);
    // Two windows side by side, and one across the first.
    const result = subtractPlanarRegions(wall, [box(4, 1, 1, 1), box(5, 1, 1, 1), box(3.5, 1.5, 1, 1)]);
    assert.ok(result.success);
    assert.deepEqual(result.warnings?.map(({ severity, path, value }) => ({ severity, path, value })), [
      { severity: "warning", path: "$input.openings[2]", value: { overlaps: 0, area: 0.25 } },
    ]);
    const apart = subtractPlanarRegions(wall, [box(0.1, 0.2, 0.2, 0.5), box(0.3, 0.2, 0.4, 0.5)]);
    assert.ok(apart.success && apart.warnings === undefined);
    // One opening twice, and one inside another.
    const same = subtractPlanarRegions(wall, [box(1, 1, 1, 1), box(1, 1, 1, 1), box(1.25, 1.25, 0.5, 0.5)]);
    assert.deepEqual(same.warnings?.map(({ value }) => value), [
      { overlaps: 0, area: 1 }, { overlaps: 0, area: 0.25 }, { overlaps: 1, area: 0.25 },
    ]);
  });
  test("joins edges that meet up to rounding", () => {
    // 0.1 + 0.2 is not 0.3 in binary64; the openings still share their edge.
    const value: IAutoMoviePlanarRegion[] = combine([box(0, 0, 1, 1)], [box(0.1, 0.2, 0.2, 0.5), box(0.3, 0.2, 0.4, 0.5)], "difference");
    assert.deepEqual(shape(value), [[4, 4]]);
    assert.ok(Math.abs(area(value) - 0.7) <= 1e-8);
  });
  test("keeps an island in a hole and a hole of the input", () => {
    const frame: IAutoMoviePlanarRegion = { ...box(0, 0, 9, 9), holes: [box(1, 1, 7, 7).outer] };
    const value: IAutoMoviePlanarRegion[] = combine([frame], [box(3, 3, 2, 2)], "union");
    assert.deepEqual(shape(value), [[4], [4, 4]]);
    assert.equal(area(value), 81 - 49 + 4);
  });
  test("parts two boxes that touch in a corner, and cuts openings that do", () => {
    assert.deepEqual(shape(combine([box(0, 0, 1, 1)], [box(1, 1, 1, 1)], "union")), [[4], [4]]);
    for (const openings of [
      [box(1, 1, 1, 1), box(2, 2, 1, 1)],
      [{ outer: [{ x: 0, y: 2 }, { x: 2, y: 1 }, { x: 2, y: 2 }] }, { outer: [{ x: 3, y: 1 }, { x: 4, y: 2 }, { x: 3, y: 2 }] }],
    ]) {
      const value: IAutoMoviePlanarRegion[] = combine([box(0, 0, 4, 4)], openings, "difference");
      assert.equal(value.length, 1);
      assert.equal(value[0]!.holes?.length, 2);
      assert.equal(area(value), 16 - openings.reduce((sum: number, one: IAutoMoviePlanarRegion): number => sum + area([one]), 0));
    }
    // Openings from side to side that touch part the wall in two.
    assert.equal(combine([box(0, 0, 4, 4)], [
      { outer: [{ x: 0, y: 2 }, { x: 2, y: 1 }, { x: 2, y: 2 }] },
      { outer: [{ x: 2, y: 2 }, { x: 3, y: 1 }, { x: 4, y: 2 }] },
    ], "difference").length, 2);
  });
  test("names the defective region", () => {
    const result = combinePlanarRegions([box(0, 0, 1, 1)], [{ outer: [{ x: 0, y: 0 }, { x: 1, y: 0 }] }], "union");
    assert.ok(!result.success);
    assert.match(result.errors[0]!.reason, /second\[0\]/);
  });
});
