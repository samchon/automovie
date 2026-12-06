import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { instant } from "./instant";

describe("instant", () => {
  test("schedules a bound on the action's own phases when it names no other", () => {
    assert.deepEqual(instant({ event: "contact" }, "rise"), {
      of: "rise",
      event: "contact",
    });
  });

  test("keeps the bound's own action, index and offset", () => {
    assert.deepEqual(
      instant({ of: "walk", event: "strike", index: 2, offset: -0.1 }, "rise"),
      { of: "walk", event: "strike", index: 2, offset: -0.1 },
    );
    assert.deepEqual(instant({ event: "strike", index: 0 }, "rise"), {
      of: "rise",
      event: "strike",
      index: 0,
    });
  });
});
