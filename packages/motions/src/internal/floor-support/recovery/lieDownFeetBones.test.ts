import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { lieDownFeetBones } from "./lieDownFeetBones";

describe("lieDownFeetBones", async () => {
  const body = await humanFixtureBody("m-average");

  test("names only bones of each foot and shank", () => {
    for (const bone of lieDownFeetBones({ body }))
      assert.match(bone, /^(left|right)(Foot|LowerLeg|Toes)$/);
  });
});
