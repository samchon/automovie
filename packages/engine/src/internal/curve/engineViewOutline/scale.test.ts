import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { scale } from "./scale";

describe("scale", () => {
  test("multiplies stations, values, jets and parameter endpoints", () => {
    assert.deepEqual(
      scale(
        {
          knots: [
            { site: "a", station: 1, value: 2, jet: { first: 3, second: null } },
            { site: "b", station: 2, value: -1 },
          ],
          parameter: { type: "root", pole: 1, end: "bottom" },
          range: { minimum: 0, maximum: null },
        },
        10,
        2,
      ),
      {
        knots: [
          { site: "a", station: 10, value: 4, jet: { first: 6, second: null } },
          { site: "b", station: 20, value: -2 },
        ],
        parameter: { type: "root", pole: 10, end: "bottom" },
        range: { minimum: 0, maximum: null },
      },
    );
    assert.deepEqual(
      scale({ knots: [], parameter: { type: "angle", bottom: -1, top: 2 } }, 3, 1)
        .parameter,
      { type: "angle", bottom: -3, top: 6 },
    );
  });

  test("swaps the range bounds under a negative value scale", () => {
    assert.deepEqual(
      scale({ knots: [], range: { minimum: -1, maximum: null } }, 1, -2).range,
      { minimum: null, maximum: 2 },
    );
  });

  test("refuses a nonpositive station scale", () => {
    assert.throws(() => scale({ knots: [] }, 0, 1), /positive station scale/);
  });
});
