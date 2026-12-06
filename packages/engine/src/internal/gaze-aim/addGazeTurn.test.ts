import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addGazeTurn } from "./addGazeTurn";

describe("addGazeTurn", (): void => {
  test("keeps a resting angle at rest when no turn is added", (): void => {
    assert.equal(addGazeTurn(null, 0), null);
  });

  test("reads rest as zero once a turn is added, and sums authored angles", (): void => {
    assert.equal(addGazeTurn(null, 5), 5);
    assert.equal(addGazeTurn(10, -3), 7);
    assert.equal(addGazeTurn(10, 0), 10);
  });
});
