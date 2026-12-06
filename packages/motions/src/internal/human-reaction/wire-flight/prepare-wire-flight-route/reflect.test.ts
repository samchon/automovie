import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { reflect } from "./reflect";

test("mirrors the neighbour through the end point", () => {
  assert.deepEqual(reflect({ x: 1, y: 2, z: 3 }, { x: 4, y: 0, z: -1 }), { x: -2, y: 4, z: 7 });
});

test("reflects back to the neighbour when applied twice (round trip)", () => {
  const end = { x: 0.5, y: -1.25, z: 2 };
  const next = { x: 3, y: 1, z: -0.75 };
  assert.deepEqual(reflect(end, reflect(end, next)), next);
});
