import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { partConstructionViewsShare } from "./partConstructionViewsShare";

describe("partConstructionViewsShare", () => {
  test("scales stations and parameter endpoints and keeps values as shares", () => {
    assert.deepEqual(
      partConstructionViewsShare({
        knots: [
          { site: "a", station: 0.1, value: 0.5, jet: { first: 2, second: -1 } },
          { site: "b", station: 0.3, value: 1 },
        ],
        parameter: { type: "root", pole: 0.3, end: "top" },
        range: { minimum: 0, maximum: 1 },
      }),
      {
        knots: [
          { site: "a", station: 100, value: 0.5, jet: { first: 2, second: -1 } },
          { site: "b", station: 300, value: 1 },
        ],
        parameter: { type: "root", pole: 300, end: "top" },
        range: { minimum: 0, maximum: 1 },
      },
    );
  });
});
