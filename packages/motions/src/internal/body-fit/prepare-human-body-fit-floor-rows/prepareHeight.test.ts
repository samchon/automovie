import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanBodyFitRowsReading } from "../IHumanBodyFitRowsReading";
import { prepareHeight } from "./prepareHeight";

describe("prepareHeight", () => {
  test("reads one segment's height from each reading", () => {
    // `prepareHeight` reads only the heights of a reading.
    const reading = { heights: [0.1, 0.25, -0.5] } as unknown as IHumanBodyFitRowsReading;
    assert.equal(prepareHeight(1)(reading), 0.25);
    assert.equal(prepareHeight(2)(reading), -0.5);
    assert.equal(
      prepareHeight(0)({ heights: [0.75] } as unknown as IHumanBodyFitRowsReading),
      0.75,
    );
  });
});
