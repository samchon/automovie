import assert from "node:assert/strict";
import { nclose, ulps } from "@automovie/config";
import { describe, test } from "vitest";

import type { IImprintSpot } from "./IImprintSpot";
import { liftOfLoad } from "./liftOfLoad";

const spot = (lower: number, height: number = 0, free: number = height): IImprintSpot => ({
  column: { x: 0, z: 0, ground: 0, height, free, history: [] },
  lower,
});

describe("liftOfLoad", () => {
  test("sinks a flat plate by its load over its columns", () => {
    assert.equal(liftOfLoad([spot(0), spot(0), spot(0), spot(0)], 1), -0.25);
    // A plate that hangs above the ground comes down to it first.
    assert.equal(liftOfLoad([spot(3), spot(3)], 1), -3.5);
  });

  test("lets a round body touch as many columns as its load needs", () => {
    // Lower sides 0, 1 and 2 above the ground, so a sink s gives s + (s - 1) + (s - 2).
    const wheel: IImprintSpot[] = [spot(2), spot(0), spot(1)];
    assert.equal(liftOfLoad(wheel, 0.5), -0.5);
    assert.equal(liftOfLoad(wheel, 2), -1.5);
    assert.equal(liftOfLoad(wheel, 6), -3);
  });

  test("rests on a print that carried the same load before", () => {
    const print: IImprintSpot[] = [spot(0, -0.25, 0), spot(0, -0.25, 0)];
    assert.equal(liftOfLoad(print, 0.5), -0.25);
    assert.equal(liftOfLoad(print, 0.3), -0.25);
    assert.ok(nclose(liftOfLoad(print, 0.8), -0.4, ulps(0.8, 2)));
  });

  test("rests a body without weight where it first touches", () => {
    assert.equal(liftOfLoad([spot(1), spot(0.5)], 0), -0.5);
  });
});
