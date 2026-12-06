import type {
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSurfaceGround } from "../surface-ground/prepareSurfaceGround";
import type { IBuiltRouteFloor } from "./IBuiltRouteFloor";
import { approachBuiltRouteFloorPoint } from "./approachBuiltRouteFloorPoint";
import { holdsBuiltRouteFloorPoint } from "./holdsBuiltRouteFloorPoint";
import { isBuiltRouteFloorPointClear } from "./isBuiltRouteFloorPointClear";
import { isBuiltRouteFloorSweepClear } from "./isBuiltRouteFloorSweepClear";
import { liftBuiltRouteFloorPoint } from "./liftBuiltRouteFloorPoint";
import { prepareBuiltRouteFloor } from "./prepareBuiltRouteFloor";
import {
  readNearestBuiltRouteFloorEdge,
} from "./readNearestBuiltRouteFloorEdge";

/** A point in the floor's horizontal plan. */
function at(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}

const surface: IAutoMovieSurface = {
  id: "floor",
  kind: "floor",
  polygon: [at(0, 0), at(4, 0), at(4, 4), at(0, 4)],
  height: { kind: "constant", value: 3 },
};
const cut = [at(1, 1), at(2, 1), at(2, 2), at(1, 2)];

/** Prepare one quarter-metre walking disc on a room with no overhead limit. */
function room(
  patch: IAutoMovieSurface,
  obstacles: readonly (readonly IAutoMovieVector3[])[],
): IBuiltRouteFloor {
  return prepareBuiltRouteFloor({
    space: "room",
    surface: patch,
    flights: [],
    obstacles,
    radius: 0.25,
    ground: prepareSurfaceGround(patch),
    headroom: () => true,
  });
}

void test("keeps a hole rim on the floor while refusing an obstacle rim", () => {
  const edge = at(1, 1.5);
  const withHole = room({ ...surface, holes: [cut] }, []);
  const withObstacle = room(surface, [cut]);
  assert.equal(holdsBuiltRouteFloorPoint(withHole, edge), true);
  assert.equal(holdsBuiltRouteFloorPoint(withObstacle, edge), false);
  assert.equal(isBuiltRouteFloorPointClear(withHole, edge), false);
  assert.equal(isBuiltRouteFloorPointClear(withObstacle, at(0.5, 1.5)), true);
});

void test("rejects an obstacle crossing and lifts an inward doorway approach", () => {
  const floor = room(surface, [cut]);
  assert.equal(isBuiltRouteFloorSweepClear(floor, at(0.5, 1.5), at(3.5, 1.5)), false);
  assert.equal(isBuiltRouteFloorSweepClear(floor, at(0.5, 0.5), at(3.5, 0.5)), true);

  const door = approachBuiltRouteFloorPoint(floor, at(0, 3))!;
  assert.deepEqual(door, at(0.25, 3));
  assert.deepEqual(liftBuiltRouteFloorPoint(floor, door), { x: 0.25, y: 3, z: 3 });
});

void test("keeps the same nearest edge when a square's ring is reversed", () => {
  const clockwise = { ...surface, polygon: [...surface.polygon].reverse() };
  for (const patch of [surface, clockwise]) {
    const nearest = readNearestBuiltRouteFloorEdge(room(patch, []), at(2, 2));
    assert.deepEqual(nearest.point, at(2, 0));
    assert.equal(nearest.distance, 2);
  }
});
