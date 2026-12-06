import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { toPhysicalSupportSpanContactsWorld } from "./toPhysicalSupportSpanContactsWorld";

describe("toPhysicalSupportSpanContactsWorld", () => {
  test("puts forward on world z and the side on world x", () => {
    assert.deepEqual(toPhysicalSupportSpanContactsWorld({ x: 3, y: 2 }), { x: 2, z: 3 });
  });
});
