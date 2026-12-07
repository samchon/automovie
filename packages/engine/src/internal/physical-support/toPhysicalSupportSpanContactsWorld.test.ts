import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { toPhysicalSupportSpanContactsWorld } from "./toPhysicalSupportSpanContactsWorld";

describe("toPhysicalSupportSpanContactsWorld", () => {
  test("puts forward on world z and the side on world x", () => {
    assert.deepEqual(toPhysicalSupportSpanContactsWorld({ x: 3, y: 2 }), { x: 2, z: 3 });
  });
});
