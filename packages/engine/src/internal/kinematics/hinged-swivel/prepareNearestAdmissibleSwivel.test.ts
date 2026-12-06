import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareNearestAdmissibleSwivel } from "./prepareNearestAdmissibleSwivel";

describe("prepareNearestAdmissibleSwivel", () => {
  test("moves a swivel to the nearest admissible arc, on any turn", () => {
    const nearest = prepareNearestAdmissibleSwivel([{ from: 0, to: 90 }]);
    assert.equal(nearest(30), 30);
    assert.equal(nearest(120), 90);
    assert.equal(
      prepareNearestAdmissibleSwivel([{ from: 350, to: 370 }])(-5),
      355,
    );
    assert.equal(prepareNearestAdmissibleSwivel([])(0), null);
  });
});
