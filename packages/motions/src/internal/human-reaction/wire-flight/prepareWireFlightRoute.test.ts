import { assert, test } from "../../../../../../test/src/support/unit";
import { prepareWireFlightRoute } from "./prepareWireFlightRoute";

test("reads unequal polyline chords by distance across a shared waypoint", () => {
  const route = prepareWireFlightRoute(
    [{ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }, { x: 3, y: 0, z: 4 }],
    "polyline",
  );
  assert.deepEqual(route.lengths, [0, 3, 7]);
  assert.equal(route.total, 7);
  assert.deepEqual([7, 0, 3, 5, 5].map((distance) => route.at(distance)), [
    { x: 3, y: 0, z: 4 },
    { x: 0, y: 0, z: 0 },
    { x: 3, y: 0, z: 0 },
    { x: 3, y: 0, z: 2 },
    { x: 3, y: 0, z: 2 },
  ]);
});

test("keeps a repeated curve waypoint at its first distance", () => {
  const start = { x: 0, y: 0, z: 0 };
  const route = prepareWireFlightRoute(
    [start, { ...start }, { x: 3, y: 0, z: 4 }],
    "curve",
  );
  assert.deepEqual(route.lengths, [0, 0, 5]);
  assert.equal(route.total, 5);
  assert.deepEqual(route.at(2.5), { x: 1.5, y: 0, z: 2 });
});
