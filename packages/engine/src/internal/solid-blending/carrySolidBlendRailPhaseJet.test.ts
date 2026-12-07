
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { carrySolidBlendRailPhaseJet } from "./carrySolidBlendRailPhaseJet";

describe("carrySolidBlendRailPhaseJet", () => {
  test("places the phase derivatives and zero transverse derivatives", () => {
    assert.deepEqual(carrySolidBlendRailPhaseJet(2, 3, 5), [2, 0, 3, 0, 0, 5]);
  });
});
