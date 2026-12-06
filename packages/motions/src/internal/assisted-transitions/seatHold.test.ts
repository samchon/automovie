import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { seatHold } from "./seatHold";

describe("seatHold", () => {
  test("holds a carried seat at the hip, ten centimetres up and 35 forward", () => {
    for (const region of ["hipLeft", "hipRight"] as const)
      assert.deepEqual(seatHold(region), {
        region,
        offset: { out: 0, up: 0.1, forward: 0.35 },
      });
  });

  test("gives each call its own hold", () => {
    assert.notEqual(seatHold("hipLeft"), seatHold("hipLeft"));
  });
});
