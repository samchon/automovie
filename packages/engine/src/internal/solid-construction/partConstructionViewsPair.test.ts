import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { partConstructionViewsPair } from "./partConstructionViewsPair";

describe("partConstructionViewsPair", () => {
  test("scales both edges to millimetres", () => {
    assert.deepEqual(
      partConstructionViewsPair({
        positive: { knots: [{ site: "a", station: 0.1, value: 0.02 }] },
        negative: { knots: [{ site: "a", station: 0.1, value: -0.03 }] },
      }),
      {
        positive: { knots: [{ site: "a", station: 100, value: 20 }] },
        negative: { knots: [{ site: "a", station: 100, value: -30 }] },
      },
    );
  });
});
