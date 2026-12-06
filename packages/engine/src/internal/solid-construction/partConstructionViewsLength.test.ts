import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { partConstructionViewsLength } from "./partConstructionViewsLength";

describe("partConstructionViewsLength", () => {
  test("scales stations, values, jets, range and parameter endpoints to millimetres", () => {
    assert.deepEqual(
      partConstructionViewsLength({
        knots: [
          { site: "a", station: 0, value: 0.02, jet: { first: 0.5, second: null } },
          { site: "b", station: 0.25, value: 0.03 },
        ],
        parameter: { type: "root", pole: 0.5, end: "bottom" },
        range: { minimum: 0.01, maximum: null },
      }),
      {
        knots: [
          { site: "a", station: 0, value: 20, jet: { first: 500, second: null } },
          { site: "b", station: 250, value: 30 },
        ],
        parameter: { type: "root", pole: 500, end: "bottom" },
        range: { minimum: 10, maximum: null },
      },
    );
  });
});
