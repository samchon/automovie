import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { builtRouteSimplify } from "./builtRouteSimplify";

test("drops a point at the exact three-dimensional distance tolerance", (): void => {
  const start: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const end: IAutoMovieVector3 = { x: 4, y: 0, z: 0 };
  // The perpendicular offsets are 3 and 4, so the distance is exactly 5.
  const raised: IAutoMovieVector3 = { x: 2, y: 3, z: 4 };
  const route: readonly IAutoMovieVector3[] = [start, raised, end];

  assert.deepEqual(builtRouteSimplify(route, 5, () => true), [start, end]);
  assert.deepEqual(builtRouteSimplify(route, 4.99, () => true), [start, raised, end]);
  assert.deepEqual(route, [start, raised, end]);
});

test("keeps the first collinear waypoint when the full shortcut is vetoed", (): void => {
  const route: readonly IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
    { x: 3, y: 0, z: 0 },
  ];
  const admits = (from: IAutoMovieVector3, to: IAutoMovieVector3): boolean =>
    from.x !== 0 || to.x !== 3;

  assert.deepEqual(builtRouteSimplify(route, 0, admits), [route[0], route[1], route[3]]);
});

test("clamps negative tolerance and preserves ownership of a short route array", (): void => {
  const route: readonly IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0.25, z: 0 },
    { x: 2, y: 0, z: 0 },
  ];
  assert.deepEqual(builtRouteSimplify(route, -1, () => true), route);
  const short: IAutoMovieVector3[] = route.slice(0, 2);
  const result: IAutoMovieVector3[] = builtRouteSimplify(short, 1, () => false);
  assert.deepEqual(result, short);
  assert.notEqual(result, short);
});
