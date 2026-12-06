import type { IAutoMovieSurface, IAutoMovieVector3, IAutoMovieViolationCollector } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateSurfaceFootprint } from "./validateSurfaceFootprint";

const xz = (points: [number, number][]): IAutoMovieVector3[] => points.map(([x, z]) => ({ x, y: 0, z }));
const square = (x: number, z: number, size: number): IAutoMovieVector3[] =>
  xz([[x, z], [x + size, z], [x + size, z + size], [x, z + size]]);

function check(polygon: IAutoMovieVector3[], holes?: IAutoMovieVector3[][]): [unknown, string][] {
  const items: [unknown, string][] = [];
  const out = { push: (_: unknown, path: unknown, message: string): void => void items.push([path, message]) };
  validateSurfaceFootprint({ polygon, holes } as IAutoMovieSurface, "$s", out as unknown as IAutoMovieViolationCollector);
  return items;
}

describe("validateSurfaceFootprint", (): void => {
  test("a footprint with disjoint holes strictly inside is valid", (): void => {
    assert.deepEqual(check(square(0, 0, 10), [square(1, 1, 2), square(5, 5, 2)]), []);
  });

  test("a hole reaching outside the footprint is refused", (): void => {
    const items = check(square(0, 0, 10), [square(8, 8, 4)]);
    assert.deepEqual(items.map((item) => item[0]), ["$s.holes[0]"]);
    assert.match(items[0]![1], /reaches outside/);
  });

  test("a hole touching the outer ring is refused", (): void => {
    const items = check(square(0, 0, 10), [square(0, 2, 2)]);
    assert.deepEqual(items.map((item) => item[0]), ["$s.holes[0]"]);
    assert.match(items[0]![1], /touches the outer ring/);
  });

  test("a later hole sharing area with an earlier one names it", (): void => {
    const items = check(square(0, 0, 10), [square(1, 1, 3), square(2, 2, 3)]);
    assert.deepEqual(items.map((item) => item[0]), ["$s.holes[1]"]);
    assert.match(items[0]![1], /hole \[0\]/);
  });

  test("an invalid outer ring still reports its holes, but checks no containment", (): void => {
    const items = check(xz([[0, 0], [1, 0]]), [xz([[0, 0], [1, 0]]), square(20, 20, 1)]);
    assert.deepEqual(items.map((item) => item[0]), ["$s.polygon", "$s.holes[0]"]);
  });

  test("an invalid hole is skipped by later overlap checks", (): void => {
    const items = check(square(0, 0, 10), [xz([[1, 1], [2, 2], [3, 3]]), square(1, 1, 3)]);
    assert.deepEqual(items.map((item) => item[0]), ["$s.holes[0]"]);
  });
});
