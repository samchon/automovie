import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { aboutEquinePitch } from "./aboutEquinePitch";
import { shiftEquinePitch } from "./shiftEquinePitch";

describe("shiftEquinePitch", (): void => {
  const pivot = { y: 1.05, z: 0.6 };
  const tilt = aboutEquinePitch(pivot, -0.12);

  test("leaves the pivot where it was", (): void => {
    assert.ok(nclose(shiftEquinePitch(tilt, pivot), 0, 1e-12));
  });


  test("moves nothing without a tilt", (): void => {
    assert.equal(shiftEquinePitch(aboutEquinePitch(pivot, 0), { y: 3, z: -2 }), 0);
  });
});
