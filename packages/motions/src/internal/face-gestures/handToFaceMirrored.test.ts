
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { handToFaceMirrored } from "./handToFaceMirrored";

describe("handToFaceMirrored", () => {
  test("keeps the right hand's region", () => {
    assert.equal(handToFaceMirrored("cheekRight", "right"), "cheekRight");
  });

  test("mirrors a sided region for the left hand", () => {
    assert.equal(handToFaceMirrored("cheekRight", "left"), "cheekLeft");
    assert.equal(handToFaceMirrored("templeLeft", "left"), "templeRight");
  });

  test("keeps a midline region for either hand", () => {
    assert.equal(handToFaceMirrored("mouth", "left"), "mouth");
    assert.equal(handToFaceMirrored("noseBridge", "left"), "noseBridge");
  });
});
