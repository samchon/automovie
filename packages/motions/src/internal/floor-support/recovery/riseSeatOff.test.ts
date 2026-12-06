import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { riseSeatOff } from "./riseSeatOff";

describe("riseSeatOff", () => {
  test("releases the seat at 36 percent of the rise (McDonald, Villarejo Mayor and Lennon 2025)", () => {
    for (const rising of [0, 1, 2.5, 3.2])
      assert.ok(Math.abs(riseSeatOff(rising) - 0.36 * rising) <= 1e-15, `${rising}`);
  });

  test("scales with the rise, so a slower rise leaves the seat later", () => {
    assert.ok(riseSeatOff(3) > riseSeatOff(2));
    assert.ok(Math.abs(riseSeatOff(4) - 2 * riseSeatOff(2)) <= 1e-15);
  });
});
