import { assert, describe, it } from "../../../../../test/src/support/unit";
import { humanFloatBesideAdmit } from "./humanFloatBesideAdmit";

describe("float beside admission", () => {
  it("cues slide-off and flotation when the chosen side is open", () => {
    assert.deepEqual(
      humanFloatBesideAdmit({
        duration: 5,
        transition: 2,
        side: "right",
        blocked: ["left"],
      }),
      [
        { name: "slideOff", time: 0 },
        { name: "afloat", time: 2 },
      ],
    );
  });

  it("reports the blocked side and refuses a transition that fills the action", () => {
    assert.throws(
      () => humanFloatBesideAdmit({
        duration: 5,
        transition: 2,
        side: "right",
        blocked: ["right"],
      }),
      { kind: "parameter", axis: "side", value: "right" },
    );
    assert.throws(
      () => humanFloatBesideAdmit({
        duration: 5,
        transition: 5,
        side: "right",
      }),
      { kind: "parameter", axis: "transition", value: 5 },
    );
  });
});
