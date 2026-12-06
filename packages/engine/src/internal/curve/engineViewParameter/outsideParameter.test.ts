import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { outsideParameter } from "./outsideParameter";

describe("outsideParameter", () => {
  test("names the station and the violated domain", () => {
    assert.equal(
      outsideParameter({ type: "root", pole: -2, end: "bottom" }, -3).message,
      "station -3 lies past the bottom root pole -2",
    );
    assert.equal(
      outsideParameter({ type: "angle", bottom: 1, top: 2 }, 0).message,
      "station 0 lies outside the angle parameter [1, 2]",
    );
  });
});
