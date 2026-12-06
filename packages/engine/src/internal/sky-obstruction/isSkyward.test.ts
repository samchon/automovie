import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isSkyward } from "./isSkyward";

describe("isSkyward", (): void => {
  const ground = { up: { x: 0, y: 3, z: 0 }, elevation: 0 };

  test("a direction with a positive share along ground up rises", (): void => {
    assert.equal(isSkyward({ x: 1, y: 0.01, z: 0 }, ground), true);
  });

  test("horizontal and downward directions do not", (): void => {
    assert.equal(isSkyward({ x: 1, y: 0, z: 0 }, ground), false);
    assert.equal(isSkyward({ x: 0, y: -1, z: 0 }, ground), false);
  });

  test("a zero ground-up vector names no sky", (): void => {
    assert.equal(isSkyward({ x: 0, y: 1, z: 0 }, { up: { x: 0, y: 0, z: 0 }, elevation: 0 }), false);
  });
});
