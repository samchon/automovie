import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { crossDifferenceInto } from "./crossDifferenceInto";

describe("crossDifferenceInto", () => {
  test("writes (a − origin) × (b − origin) into the target", () => {
    const target = { x: 9, y: 9, z: 9 };
    crossDifferenceInto(
      target,
      { x: 1, y: 1, z: 1 },
      { x: 2, y: 3, z: 4 },
      { x: 5, y: 6, z: 7 },
    );
    assert.deepStrictEqual(target, { x: -3, y: 6, z: -3 });
  });

  test("reads every input before writing, so the target may alias one", () => {
    const a = { x: 2, y: 0, z: 0 };
    crossDifferenceInto(a, { x: 0, y: 0, z: 0 }, a, { x: 0, y: 3, z: 0 });
    assert.deepStrictEqual(a, { x: 0, y: 0, z: 6 });
  });
});
