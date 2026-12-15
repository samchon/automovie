import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreDefaultHumanoidRom } from "@automovie/core";
import type { IAutoMovieAngleRange } from "@automovie/interface";


import { prepareTaken } from "./prepareTaken";

/** The chest's and the spine's axial ranges. */
const CHEST: IAutoMovieAngleRange = AutoMovieCoreDefaultHumanoidRom.chest!.twist!;
const SPINE: IAutoMovieAngleRange = AutoMovieCoreDefaultHumanoidRom.spine!.twist!;

describe("prepareTaken", () => {
  const taken = prepareTaken();
  // The yaw that brings the first of the two joints to its axial bound, the
  // chest taking 0.6 of it and the spine the rest.
  const most: number = Math.min(CHEST.max / 0.6, SPINE.max / 0.4);
  const least: number = Math.max(CHEST.min / 0.6, SPINE.min / 0.4);

  test("takes a yaw inside both twist ranges whole", () => {
    assert.equal(taken({}, 0), 0);
    assert.equal(taken({}, most / 2), most / 2);
    assert.equal(taken({}, least / 2), least / 2);
  });

  test("stops at the first joint's bound on either side", () => {
    assert.equal(taken({}, most + 10), most);
    assert.equal(taken({}, least - 10), least);
  });

  test("takes only the room a held twist leaves", () => {
    // The chest already at its bound leaves no room that way and the whole
    // room the other way.
    const held = { chest: [0, 0, CHEST.max] as [number, number, number] };
    assert.equal(taken(held, 10), 0);
    assert.equal(taken(held, -10), -10);
  });
});
