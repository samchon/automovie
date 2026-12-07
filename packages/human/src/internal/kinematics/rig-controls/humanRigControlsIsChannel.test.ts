import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanRigControlsIsChannel } from "./humanRigControlsIsChannel";

describe("humanRigControlsIsChannel", () => {
  test("admits a sided angular path and refuses a template or a jaw distance", () => {
    assert.equal(humanRigControlsIsChannel("legs.left.knee.rotation"), true);
    assert.equal(humanRigControlsIsChannel("legs.<side>.knee.rotation"), false);
    assert.equal(humanRigControlsIsChannel("head.jaw.opening"), false);
  });
});
