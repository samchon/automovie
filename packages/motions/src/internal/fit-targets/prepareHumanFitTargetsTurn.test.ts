import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFitTargetsTurn } from "./prepareHumanFitTargetsTurn";

describe("prepareHumanFitTargetsTurn", () => {
  const s: number = Math.sin(Math.PI / 4);
  const c: number = Math.cos(Math.PI / 4);

  test("is the rotation vector taking the current turn to the goal", () => {
    // Goal a quarter turn about +z from the identity.
    const v = prepareHumanFitTargetsTurn({ x: 0, y: 0, z: s, w: c })({ x: 0, y: 0, z: 0, w: 1 });
    assert.ok(Math.abs(v.x) <= 1e-12 && Math.abs(v.y) <= 1e-12);
    assert.ok(Math.abs(v.z - Math.PI / 2) <= 1e-12);
  });

  test("takes the short way whichever sign the quaternion carries", () => {
    const turn = prepareHumanFitTargetsTurn({ x: 0, y: 0, z: -s, w: -c });
    const v = turn({ x: 0, y: 0, z: 0, w: 1 });
    assert.ok(Math.abs(v.z - Math.PI / 2) <= 1e-12);
  });

  test("is zero at the goal", () => {
    const goal = { x: 0.1, y: 0.2, z: 0.3, w: Math.sqrt(1 - 0.14) };
    const v = prepareHumanFitTargetsTurn(goal)(goal);
    assert.deepEqual(v, { x: 0, y: 0, z: 0 });
  });
});
