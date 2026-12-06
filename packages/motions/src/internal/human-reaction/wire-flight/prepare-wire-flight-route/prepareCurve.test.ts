import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { preparePolyline } from "./preparePolyline";
import { prepareCurve } from "./prepareCurve";

const points = [
  { x: 0, y: 0, z: 0 },
  { x: 2, y: 1, z: 0 },
  { x: 3, y: 1, z: 2 },
  { x: 5, y: 0, z: 2 },
];

test("passes every authored point at its own distance", () => {
  const route = prepareCurve(points);
  points.forEach((point, k) => {
    const at = route.at(route.lengths[k]!);
    assert.ok(
      Math.abs(at.x - point.x) < 1e-9 && Math.abs(at.y - point.y) < 1e-9 && Math.abs(at.z - point.z) < 1e-9,
      String(k),
    );
  });
  assert.equal(route.lengths[0], 0);
  assert.equal(route.lengths.at(-1), route.total);
});

test("runs at least the polyline's length, with distances that never fall", () => {
  const route = prepareCurve(points);
  assert.ok(route.total >= preparePolyline(points).total);
  for (let k = 1; k < route.lengths.length; ++k)
    assert.ok(route.lengths[k]! > route.lengths[k - 1]!, String(k));
});

test("keeps a repeated waypoint at its first distance and falls back to a line below three points", () => {
  const start = { x: 0, y: 0, z: 0 };
  const route = prepareCurve([start, { ...start }, { x: 3, y: 0, z: 4 }]);
  assert.deepEqual(route.lengths, [0, 0, 5]);
  assert.equal(route.total, 5);
  assert.deepEqual(route.at(2.5), { x: 1.5, y: 0, z: 2 });
});
