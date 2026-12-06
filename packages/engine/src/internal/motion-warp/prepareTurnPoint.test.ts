import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTurnPoint } from "./prepareTurnPoint";

describe("prepareTurnPoint", () => {
  test("without a pivot returns the point itself", () => {
    const point = { x: 1, y: 2, z: 3 };
    assert.equal(prepareTurnPoint(undefined)(point, 90), point);
  });
  test("turns the point about +Y through the pivot", () => {
    const turn = prepareTurnPoint({ x: 1, y: 0, z: 1 });
    const moved = turn({ x: 1, y: 4, z: 3 }, 90);
    assert.ok(Math.abs(moved.x - 3) < 1e-12);
    assert.equal(moved.y, 4);
    assert.ok(Math.abs(moved.z - 1) < 1e-12);
    const back = turn({ x: 1, y: 4, z: 3 }, 180);
    assert.ok(Math.abs(back.x - 1) < 1e-12 && Math.abs(back.z + 1) < 1e-12);
  });
  test("copies the pivot so a later change to it moves nothing", () => {
    const pivot = { x: 0, y: 0, z: 0 };
    const turn = prepareTurnPoint(pivot);
    pivot.x = 100;
    const moved = turn({ x: 0, y: 0, z: 2 }, 90);
    assert.ok(Math.abs(moved.x - 2) < 1e-12 && Math.abs(moved.z) < 1e-12);
  });
});
