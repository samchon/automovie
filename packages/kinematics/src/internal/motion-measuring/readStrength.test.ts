import type { IAutoMovieRigStrength } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readStrength } from "./readStrength";

describe("Strength at a value and a speed", (): void => {
  const strength: IAutoMovieRigStrength = {
    raising: { most: 200, byValue: [{ at: 0, factor: 0.5 }, { at: 100, factor: 1 }], bySpeed: [{ at: -100, factor: 1.4 }, { at: 0, factor: 1 }, { at: 100, factor: 0 }], braking: 220 },
    lowering: { most: 80, bySpeed: [{ at: -50, factor: 0.8 }, { at: 0, factor: 1 }] },
  };

  test("each direction reads its own tables, straight between the rows and constant beyond them", (): void => {
    assert.equal(readStrength(strength, 50, 0, true), 150);
    assert.equal(readStrength(strength, -20, 0, true), 100);
    assert.equal(readStrength(strength, 100, 50, true), 100);
    assert.equal(readStrength(strength, 50, 0, false), 80);
    // Toward smaller values a falling value is the way of the effort.
    assert.equal(readStrength(strength, 50, -500, false), 80);
  });

  test("an effort against the motion is braking, bounded in its own direction alone", (): void => {
    assert.equal(readStrength(strength, 100, -100, true), 220);
    assert.equal(readStrength(strength, 0, -100, true), 140);
    assert.equal(readStrength(strength, 0, 50, false), 64);
  });
});
