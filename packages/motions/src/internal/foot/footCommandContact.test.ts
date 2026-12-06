import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { footCommandContact } from "./footCommandContact";

test("puts the side's foot on its support for the command's span, as shares of the action", () => {
  assert.deepEqual(footCommandContact("right", { kind: "ground" }, "bear", "ball", 0.5, 1.5, 2), {
    part: "rightFoot",
    support: { kind: "ground" },
    kind: "bear",
    socket: "ball",
    start: 0.25,
    end: 0.75,
  });
});
