import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareGradedComponent } from "./prepareGradedComponent";

describe("prepareGradedComponent", () => {
  test("projects a component by along over span", () => {
    const read = prepareGradedComponent(-3, 2);
    assert.equal(read(0), 0);
    assert.equal(read(4), -6);
    assert.equal(prepareGradedComponent(0, 2)(5), 0);
  });

  test("keeps a result whose product underflows, with its sign", () => {
    assert.equal(-1e-200 * 1e-200, -0);
    assert.equal(prepareGradedComponent(-1e-200, 1e-200)(1e-200), -1e-200);
    assert.equal(prepareGradedComponent(1e-200, 1e-200)(1e-200), 1e-200);
  });

  test("keeps a result whose product overflows", () => {
    assert.equal(prepareGradedComponent(1e200, 1e200)(1e200), 1e200);
    assert.equal(prepareGradedComponent(-1e200, 1e200)(1e200), -1e200);
  });
});
