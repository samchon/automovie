import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareNearestStaggerBearing } from "./prepareNearestStaggerBearing";

test("keeps interior queries and projects outside queries onto a fixed outline", () => {
  const outline = [
    { x: -1, y: 0, z: -1 },
    { x: 1, y: 0, z: -1 },
    { x: 1, y: 0, z: 1 },
    { x: -1, y: 0, z: 1 },
  ];
  const read = prepareNearestStaggerBearing(outline);
  const inside = { x: 0.25, y: 0, z: -0.5 };
  assert.equal(read(inside), inside);

  outline[1]!.x = 10;
  outline[2]!.x = 10;
  assert.deepEqual(read({ x: 3, y: 0, z: 0.5 }), { x: 1, y: 0, z: 0.5 });
  assert.deepEqual(read({ x: -3, y: 0, z: -3 }), { x: -1, y: 0, z: -1 });
});

test("copies the returned point of a degenerate one-point outline", () => {
  const read = prepareNearestStaggerBearing([{ x: 1, y: 0, z: 3 }]);
  const first = read({ x: -2, y: 0, z: -2 });
  first.z = 20;
  assert.deepEqual(read({ x: 3, y: 0, z: 4 }), { x: 1, y: 0, z: 3 });
});
