import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { address } from "./address";

describe("address", (): void => {
  test("writes the kind, a colon and the ids joined by slashes", (): void => {
    assert.equal(address("prototype", "chair"), "prototype:chair");
    assert.equal(address("prototype-part", "chair", "seat"), "prototype-part:chair/seat");
    assert.equal(address("element", "house/door"), "element:house/door");
  });
});
