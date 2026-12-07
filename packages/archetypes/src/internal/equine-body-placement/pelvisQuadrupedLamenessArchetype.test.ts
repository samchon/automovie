import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { pelvisQuadrupedLamenessArchetype } from "./pelvisQuadrupedLamenessArchetype";

describe("pelvisQuadrupedLamenessArchetype", (): void => {
  test("starts at 3 mm of pelvic asymmetry and scales by grade", (): void => {
    assert.ok(nclose(pelvisQuadrupedLamenessArchetype("subtle"), 0.003, 1e-15));
    assert.ok(nclose(pelvisQuadrupedLamenessArchetype("mild"), 0.006, 1e-15));
    assert.ok(nclose(pelvisQuadrupedLamenessArchetype("moderate"), 0.012, 1e-15));
  });
});
