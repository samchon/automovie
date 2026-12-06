import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { affordanceLeadingTravel } from "./affordanceLeadingTravel";

describe("affordanceLeadingTravel", (): void => {
  test("inverts the coupling once, within an optional leader domain", (): void => {
    assert.equal(affordanceLeadingTravel({ type: "ratio", id: "l", ratio: 4 }, 2), 0.5);
    assert.equal(affordanceLeadingTravel({ type: "ratio", id: "l", ratio: 4 }, 2, { minimum: 0, maximum: 0.25 }), null);
  });
});
