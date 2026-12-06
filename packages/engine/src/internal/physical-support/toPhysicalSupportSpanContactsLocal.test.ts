import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { toPhysicalSupportSpanContactsLocal } from "./toPhysicalSupportSpanContactsLocal";

describe("toPhysicalSupportSpanContactsLocal", () => {
  test("reads world z as forward and world x as the side in the world frame", () => {
    // The frame faces +z from the origin: forward is z and the side is x.
    assert.deepEqual(toPhysicalSupportSpanContactsLocal({ x: 2, z: 3 }), { x: 3, y: 2 });
  });
});
