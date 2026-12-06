import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IBuiltRouteFloor } from "./IBuiltRouteFloor";
import { builtRouteFloorSearch } from "./builtRouteFloorSearch";
import { prepareBuiltRouteFloor } from "./prepareBuiltRouteFloor";

const COLUMN: IAutoMovieVector3[] = [
  point(-1, -1),
  point(1, -1),
  point(1, 1),
  point(-1, 1),
];
const WALL: IAutoMovieVector3[] = [
  point(-0.25, -4),
  point(0.25, -4),
  point(0.25, 4),
  point(-0.25, 4),
];
const LOWER_LEFT: IAutoMovieVector3 = point(-1.5, -1.5);
const LOWER_RIGHT: IAutoMovieVector3 = point(1.5, -1.5);
const START: IAutoMovieVector3 = point(-3, 0);
const END: IAutoMovieVector3 = point(3, 0);

void test("takes a clear segment without constructing fixed corner visibility", () => {
  const floor = room(COLUMN);
  const from = point(-3, -2);
  const to = point(3, -2);
  const before = floor.grid.stamp;

  assert.deepEqual(builtRouteFloorSearch(floor, from, to), [from, to]);
  assert.equal(floor.cornerDistances, null);
  assert.equal(floor.grid.stamp - before, 1);
});

void test("breaks an exact detour tie by corner order and constructs visibility once", () => {
  const floor = room(COLUMN);
  const wanted = [START, LOWER_LEFT, LOWER_RIGHT, END];
  const before = floor.grid.stamp;

  // Both detours have two diagonals with 1.5 m legs and a 3 m side.
  const cold = builtRouteFloorSearch(floor, START, END);
  assert.deepEqual(cold, wanted);
  const coldSweeps = floor.grid.stamp - before;
  const visibility = floor.cornerDistances;
  assert(visibility);
  assert.deepEqual(visibility.map((row) => Array.from(row)), [
    [],
    [3],
    [3, Infinity],
    [Infinity, 3, 3],
  ]);

  assert.equal(builtRouteFloorSearch(room(WALL), START, END), null);
  assert.deepEqual(builtRouteFloorSearch(floor, END, START), [
    END,
    LOWER_RIGHT,
    LOWER_LEFT,
    START,
  ]);
  const repeat = floor.grid.stamp;
  assert.deepEqual(builtRouteFloorSearch(floor, START, END), wanted);
  const repeatSweeps = floor.grid.stamp - repeat;
  assert.strictEqual(floor.cornerDistances, visibility);
  assert.equal(
    coldSweeps - repeatSweeps,
    6,
    "only the first search sweeps the six fixed corner pairs",
  );
});

void test("refuses a disconnected goal instead of returning a partial path", () => {
  const floor = room(WALL);

  // The wall reaches both outer edges. All four corners are clear, but no route
  // can cross between the two components even through those corners.
  assert.equal(builtRouteFloorSearch(floor, START, END), null);
  assert.equal(builtRouteFloorSearch(floor, END, START), null);
  const sameSide = point(-2, 2);
  assert.deepEqual(builtRouteFloorSearch(floor, START, sameSide), [
    START,
    sameSide,
  ]);
});

function room(obstacle: readonly IAutoMovieVector3[]): IBuiltRouteFloor {
  const floor = prepareBuiltRouteFloor({
    space: "room",
    surface: {
      id: "floor",
      kind: "floor",
      polygon: [point(-4, -4), point(4, -4), point(4, 4), point(-4, 4)],
      height: { kind: "constant", value: 0 },
    },
    flights: [],
    obstacles: [obstacle],
    radius: 0.25,
    ground: () => 0,
    headroom: () => true,
  });
  // Supply a small, already clear candidate set in plan-coordinate order.
  return {
    ...floor,
    corners: [LOWER_LEFT, point(-1.5, 1.5), LOWER_RIGHT, point(1.5, 1.5)],
  };
}

function point(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}
