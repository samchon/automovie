import assert from "node:assert/strict";
import type {
  IAutoMoviePlanarPoint,
  IAutoMoviePlanarRegion,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { planarRegionFailure } from "../planar-region/planarRegionFailure";
import { subtractPolygons } from "./subtractPolygons";

type Ring = IAutoMoviePlanarPoint[];

function ring(...points: [number, number][]): Ring {
  return points.map(([x, y]: [number, number]): IAutoMoviePlanarPoint => ({ x, y }));
}

function box(minX: number, minY: number, maxX: number, maxY: number): Ring {
  return ring([minX, minY], [maxX, minY], [maxX, maxY], [minX, maxY]);
}

/** Signed area, positive counterclockwise. */
function area(points: readonly IAutoMoviePlanarPoint[]): number {
  return (
    points.reduce(
      (sum: number, a: IAutoMoviePlanarPoint, index: number): number => {
        const b: IAutoMoviePlanarPoint = points[(index + 1) % points.length]!;
        return sum + a.x * b.y - a.y * b.x;
      },
      0,
    ) / 2
  );
}

function netArea(regions: readonly IAutoMoviePlanarRegion[]): number {
  return regions.reduce(
    (sum: number, { outer, holes }: IAutoMoviePlanarRegion): number =>
      [outer, ...(holes ?? [])].reduce(
        (total: number, path: readonly IAutoMoviePlanarPoint[]): number =>
          total + area(path),
        sum,
      ),
    0,
  );
}

/** Even-odd membership over every ring of every region. */
function covers(
  regions: readonly IAutoMoviePlanarRegion[],
  x: number,
  y: number,
): boolean {
  let inside: boolean = false;
  for (const { outer, holes } of regions)
    for (const path of [outer, ...(holes ?? [])])
      for (const [index, a] of path.entries()) {
        const b: IAutoMoviePlanarPoint = path[(index + 1) % path.length]!;
        if (a.y > y !== b.y > y && x < a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y))
          inside = !inside;
      }
  return inside;
}

function corners(path: readonly IAutoMoviePlanarPoint[]): string[] {
  return path.map(({ x, y }: IAutoMoviePlanarPoint): string => `${x},${y}`).sort();
}

describe("subtractPolygons", (): void => {
  test("keeps an untouched ring at its own coordinates", (): void => {
    const square: Ring = box(0.1, 0.2, 0.7, 0.9);
    const [kept, ...rest] = subtractPolygons([square], [box(2, 2, 3, 3)]);
    assert.equal(rest.length, 0);
    assert.deepEqual(corners(kept!.outer), corners(square));
    assert.deepEqual(kept!.holes, []);
    assert.ok(area(kept!.outer) > 0);
  });

  test("opens a hole, a notch, two halves and nothing", (): void => {
    const square: Ring = box(0, 0, 1, 1);
    const [holed] = subtractPolygons([square], [box(0.25, 0.25, 0.5, 0.75)]);
    assert.deepEqual(corners(holed!.outer), corners(square));
    assert.deepEqual(corners(holed!.holes![0]!), corners(box(0.25, 0.25, 0.5, 0.75)));
    assert.ok(area(holed!.holes![0]!) < 0);

    const [notched, ...rest] = subtractPolygons([square], [box(0.25, -1, 0.5, 0.75)]);
    assert.equal(rest.length, 0);
    assert.deepEqual(
      corners(notched!.outer),
      corners(
        ring([0, 0], [0.25, 0], [0.25, 0.75], [0.5, 0.75], [0.5, 0], [1, 0], [1, 1], [0, 1]),
      ),
    );
    const halves = subtractPolygons([square], [box(0.25, -1, 0.5, 2)]);
    assert.deepEqual(
      halves.map(({ outer }) => corners(outer)).sort(),
      [corners(box(0, 0, 0.25, 1)), corners(box(0.5, 0, 1, 1))].sort(),
    );
    assert.deepEqual(subtractPolygons([square], [box(0, 0, 1, 1)]), []);
    assert.deepEqual(subtractPolygons([square], [box(-1, -1, 2, 2)]), []);
  });

  test("shares edges with the rings it removes without leaving a sliver", (): void => {
    // A corner bite and a side bite whose edges lie on the square's edges.
    const left = subtractPolygons(
      [box(0, 0, 1, 1)],
      [box(0, 0, 0.5, 0.5), box(0.5, 0, 1, 0.25)],
    );
    assert.equal(left.length, 1);
    assert.deepEqual(
      corners(left[0]!.outer),
      corners(ring([0.5, 0.25], [1, 0.25], [1, 1], [0, 1], [0, 0.5], [0.5, 0.5])),
    );
  });

  test("nests an island inside a hole as its own region", (): void => {
    const left = subtractPolygons(
      [box(0, 0, 8, 8), box(3, 3, 5, 5)],
      // A frame drawn clockwise inside counterclockwise winds to zero within.
      [box(1, 1, 7, 7), [...box(2, 2, 6, 6)].reverse()],
    );
    const outers: string[][] = left.map(({ outer }) => corners(outer)).sort();
    assert.equal(left.length, 2);
    assert.ok(outers.some((one) => one.join() === corners(box(0, 0, 8, 8)).join()));
    assert.ok(outers.some((one) => one.join() === corners(box(2, 2, 6, 6)).join()));
    assert.equal(netArea(left), 64 - 36 + 16);
  });

  test("matches point membership for overlapping slanted rings", (): void => {
    // Deterministic scattered convex rings, several overlapping.
    let seed: number = 11;
    function draw(): number {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    }
    function blob(x: number, y: number, radius: number, count: number): Ring {
      const turn: number = draw();
      return Array.from({ length: count }, (_: unknown, index: number) => {
        const angle: number = 2 * Math.PI * ((index + turn) / count);
        return { x: x + radius * Math.cos(angle), y: y + radius * Math.sin(angle) };
      });
    }
    for (let round: number = 0; round < 60; ++round) {
      const subject: Ring = blob(0, 0, 1, 3 + (round % 5));
      const clip: Ring[] = Array.from({ length: 1 + (round % 6) }, () =>
        blob(2 * draw() - 1, 2 * draw() - 1, 0.1 + 0.5 * draw(), 3 + Math.floor(5 * draw())),
      );
      const left = subtractPolygons([subject], clip);
      let held: number = 0;
      for (let index: number = 0; index < 400; ++index) {
        const x: number = 2 * draw() - 1;
        const y: number = 2 * draw() - 1;
        const expected: boolean =
          covers([{ outer: subject }], x, y) &&
          clip.every((one: Ring): boolean => !covers([{ outer: one }], x, y));
        assert.equal(covers(left, x, y), expected, `round ${round} at ${x}, ${y}`);
        if (expected) ++held;
      }
      assert.ok(netArea(left) >= 0);
      if (held > 0) assert.ok(left.length > 0);
      for (const region of left)
        assert.equal(planarRegionFailure(region, `round ${round}`), null);
      assert.deepEqual(subtractPolygons([subject], clip), left);
    }
  });

  test("returns nothing for a ring without extent", (): void => {
    assert.deepEqual(subtractPolygons([ring([1, 1], [1, 1], [1, 1])], []), []);
    assert.deepEqual(subtractPolygons([ring([0, 0], [1, 1], [2, 2])], []), []);
  });
});
