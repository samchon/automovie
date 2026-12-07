import assert from "node:assert/strict";
import { test } from "vitest";
import { passageLandingName } from "./passageLandingName";

test("names a bare anchor by its path and an opening by its opening path", (): void => {
  assert.equal(passageLandingName("plaza/east"), "plaza/east");
  assert.equal(passageLandingName({ opening: "hall/door" }), "hall/door");
});
