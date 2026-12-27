import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingOpponent } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { INearestPlace } from "./INearestPlace";
import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";
import { borderShapes } from "./borderShapes";
import { excessOver } from "./excessOver";
import { nearestPlace } from "./nearestPlace";

describe("The nearest allowed place in a plane", (): void => {
  const aside: IPlanePoint = { x: 1, z: 0 };
  const named = (part: string): IAutoMovieStagingOpponent => ({ type: "limit", body: "body", part, field: "size", limit: { value: 1, unit: "m" } });
  const draw = (seed: number): (() => number) => {
    let state: number = seed;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 2147483648 - 1;
    };
  };
  const square: readonly IPlanePoint[] = [{ x: -1, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: -1, z: 1 }];

  test("no allowed point of a grid is nearer, and no answer lies outside", (): void => {
    const random = draw(11);
    let empty: number = 0;
    for (let round: number = 0; round < 300; ++round) {
      const shapes: readonly IPlaceShape[] = [
        { type: "inside", x: 0.6 * random(), z: 0.6 * random(), size: 0.9 + 0.4 * random(), by: named("first") },
        { type: "inside", x: 0.6 * random(), z: 0.6 * random(), size: 0.9 + 0.4 * random(), by: named("second") },
        { type: "outside", x: 0.6 * random(), z: 0.6 * random(), size: 0.35 + 0.3 * random(), by: named("hole") },
        ...borderShapes(square, [{ x: 0.1, z: 0.1 }, { x: -0.1, z: -0.2 }], named("border")),
      ];
      const wanted: IPlanePoint = { x: 2 * random(), z: 2 * random() };
      const found: INearestPlace | null = nearestPlace(wanted, shapes, aside);
      let least: number = Number.POSITIVE_INFINITY;
      for (let column: number = 0; column <= 80; ++column)
        for (let row: number = 0; row <= 80; ++row) {
          const place: IPlanePoint = { x: column / 40 - 1, z: row / 40 - 1 };
          if (shapes.every((shape) => excessOver(shape, place) <= 0)) least = Math.min(least, AutoMovieGeometryMath.hypot(place.x - wanted.x, place.z - wanted.z));
        }
      if (found) {
        assert.ok(shapes.every((shape) => excessOver(shape, found) <= 1e-11));
        assert.ok(found.moved <= least + 1e-11);
      } else {
        empty += 1;
        assert.equal(least, Number.POSITIVE_INFINITY);
      }
    }
    assert.ok(empty < 150);
  });

  test("no free point of a grid is nearer with taken areas, and no answer lies in one of them", (): void => {
    const random = draw(5);
    for (let round: number = 0; round < 300; ++round) {
      const shapes: readonly IPlaceShape[] = [
        { type: "inside", x: 0.3 * random(), z: 0.3 * random(), size: 0.9 + 0.3 * random(), by: named("reach") },
        ...borderShapes(square, [{ x: 0, z: 0 }], named("border")),
      ];
      const taken: readonly (readonly IPlaceShape[])[] = Array.from({ length: round % 4 }, (_, index) => {
        const [x, z, angle] = [0.7 * random(), 0.7 * random(), 3 * random()];
        const [wide, deep] = [0.3 + 0.2 * random(), 0.3 + 0.2 * random()];
        const [c, s] = [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
        const outline: readonly IPlanePoint[] = square.map((corner) => ({
          x: x + c * wide * corner.x + s * deep * corner.z, z: z - s * wide * corner.x + c * deep * corner.z,
        }));
        return borderShapes(outline, [{ x: 0, z: 0 }], named(`taken-${index}`));
      });
      const outside = (area: readonly IPlaceShape[], place: IPlanePoint): number => Math.max(...area.map((edge) => excessOver(edge, place)));
      const wanted: IPlanePoint = { x: random(), z: random() };
      const found: INearestPlace | null = nearestPlace(wanted, shapes, aside, taken);
      let least: number = Number.POSITIVE_INFINITY;
      for (let column: number = 0; column <= 80; ++column)
        for (let row: number = 0; row <= 80; ++row) {
          const place: IPlanePoint = { x: column / 40 - 1, z: row / 40 - 1 };
          if (shapes.every((shape) => excessOver(shape, place) <= 0) && taken.every((area) => outside(area, place) >= 0))
            least = Math.min(least, AutoMovieGeometryMath.hypot(place.x - wanted.x, place.z - wanted.z));
        }
      if (found) {
        assert.ok(shapes.every((shape) => excessOver(shape, found) <= 1e-11) && taken.every((area) => outside(area, found) >= -1e-11));
        assert.ok(found.moved <= least + 1e-11);
      } else assert.equal(least, Number.POSITIVE_INFINITY);
    }
  });

  test("an allowed place stays, and a moved one names what it broke", (): void => {
    const shapes: readonly IPlaceShape[] = [
      { type: "inside", x: 0, z: 0, size: 2, by: named("reach") }, ...borderShapes(square, [{ x: 0, z: 0 }], named("border")),
    ];
    assert.deepEqual(nearestPlace({ x: 0.5, z: -0.5 }, shapes, aside), { x: 0.5, z: -0.5, moved: 0, by: null });
    const moved: INearestPlace | null = nearestPlace({ x: 1.25, z: 0.5 }, shapes, aside);
    assert.deepEqual(moved && [moved.x, moved.z, moved.moved, moved.by], [1, 0.5, 0.25, named("border")]);
    const corner: INearestPlace | null = nearestPlace({ x: 4, z: 5 }, shapes, aside);
    assert.deepEqual(corner && [corner.x, corner.z], [1, 1]);
  });

  test("an allowed place is told after one test of each shape", (): void => {
    let reads: number = 0;
    const count = (shape: IPlaceShape): IPlaceShape => ({ ...shape, get type() { reads += 1; return shape.type; } });
    const sides: readonly IPlaceShape[] = Array.from({ length: 40 }, (_, index) => {
      const angle: number = AutoMovieGeometryMath.radians(9 * index);
      return count({ type: "edge", x: AutoMovieGeometryMath.cos(angle), z: AutoMovieGeometryMath.sin(angle), size: 1, by: named("border") });
    });
    assert.equal(nearestPlace({ x: 0.2, z: 0.1 }, sides, aside)?.moved, 0);
    assert.equal(reads, sides.length);
  });

  test("two equally near exits keep the first shape, even where a projection is blocked", (): void => {
    const hole: IPlaceShape = { type: "outside", x: 0, z: 0, size: 1, by: named("hole") };
    const wall: IPlaceShape = { type: "edge", x: 1, z: 0, size: 0, by: named("wall") };
    const exit = nearestPlace({ x: 0, z: 0 }, [hole, wall], aside);
    assert.ok(exit && exit.x === 0 && Math.abs(exit.z) === 1 && exit.by === hole.by);
    const other = { ...wall, by: named("other") };
    for (const pair of [[wall, other], [other, wall]])
      assert.equal(nearestPlace({ x: 1, z: 0 }, pair, aside)?.by, pair[0]!.by);
  });

  test("a blocked projection reads each opponent once across all its meetings", (): void => {
    let reads: number = 0;
    const edges: IPlaceShape[] = Array.from({ length: 16 }, (_, i) => {
      const angle = AutoMovieGeometryMath.radians(22.5 * i);
      const by = named(String(i));
      return {
        type: "edge", x: AutoMovieGeometryMath.cos(angle), z: AutoMovieGeometryMath.sin(angle), size: 1,
        get by() { ++reads; return by; },
      };
    });
    const found = nearestPlace({ x: 2, z: 2 }, edges, aside);
    assert.ok(found && Math.abs(found.moved - (2 * Math.SQRT2 - 1)) < 1e-12);
    assert.equal(reads, edges.length);
  });

  test("a place at the centre of a hole goes to the stated side", (): void => {
    const hole: IPlaceShape = { type: "outside", x: 3, z: 4, size: 0.5, by: named("hole") };
    const found: INearestPlace | null = nearestPlace({ x: 3, z: 4 }, [hole], { x: 0, z: 1 });
    assert.deepEqual(found && [found.x, found.z, found.moved], [3, 4.5, 0.5]);
  });

  test("a coordinate held by two opposite lines is kept", (): void => {
    const lines: readonly IPlaceShape[] = [1, -1].map((sign) => ({ type: "edge", x: sign, z: 0, size: sign * 0.3, by: named("held") }));
    const found: INearestPlace | null = nearestPlace({ x: 1, z: 7 }, [...lines, { type: "inside", x: 0, z: 0, size: 0.5, by: named("reach") }], aside);
    assert.ok(found && Math.abs(found.x - 0.3) < 1e-12 && Math.abs(found.z - 0.4) < 1e-12);
  });

  test("two discs meet up to the distance of both radii and no farther", (): void => {
    const discs = (distance: number): readonly IPlaceShape[] => [0, distance].map((x) => ({ type: "inside", x, z: 0, size: 1, by: named("reach") }));
    assert.ok(nearestPlace({ x: 9, z: 9 }, discs(2), aside));
    assert.ok(nearestPlace({ x: 9, z: 9 }, discs(2 - 1e-6), aside));
    assert.equal(nearestPlace({ x: 9, z: 9 }, discs(2 + 1e-6), aside), null);
  });

  test("an outline counts in either order of its corners, and an edge and a point keep an end on them", (): void => {
    const inner: IPlanePoint = { x: 0.2, z: 0.3 };
    for (const outline of [square, [...square].reverse()])
      assert.ok(borderShapes(outline, [{ x: 0, z: 0 }], named("border")).every((side) => excessOver(side, inner) < 0));
    const on = (outline: readonly IPlanePoint[], wanted: IPlanePoint): readonly (number | undefined)[] => {
      const found: INearestPlace | null = nearestPlace(wanted, borderShapes(outline, [{ x: 0, z: 0 }], named("border")), aside);
      return [found?.x, found?.z];
    };
    const edge: readonly IPlanePoint[] = [{ x: 0, z: 1 }, { x: 2, z: 1 }];
    assert.deepEqual([on(edge, { x: 0.5, z: 4 }), on(edge, { x: 5, z: -3 }), on(edge, { x: -1, z: 1 })], [[0.5, 1], [2, 1], [0, 1]]);
    assert.deepEqual(on([{ x: 3, z: 4 }], { x: 0, z: 0 }), [3, 4]);
  });

  test("all lengths times one factor give the place times it", (): void => {
    const make = (size: number): INearestPlace | null => nearestPlace({ x: 1.7 * size, z: 0.4 * size }, [
      { type: "inside", x: -0.2 * size, z: 0, size: size, by: named("first") }, { type: "inside", x: 0.3 * size, z: 0.1 * size, size, by: named("second") },
      { type: "outside", x: 0.5 * size, z: 0, size: 0.4 * size, by: named("hole") },
    ], aside);
    const one: INearestPlace | null = make(1);
    for (const size of [0.01, 100]) {
      const other: INearestPlace | null = make(size);
      assert.ok(one && other && Math.abs(other.x - size * one.x) < 1e-11 * size && Math.abs(other.z - size * one.z) < 1e-11 * size);
    }
  });
});
