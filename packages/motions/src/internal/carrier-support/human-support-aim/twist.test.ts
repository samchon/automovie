import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreDefaultHumanoidRom } from "@automovie/core";
import type { IAutoMovieAngleRange } from "@automovie/interface";


import { twist } from "./twist";

/** The chest's axial range. */
const CHEST: IAutoMovieAngleRange = AutoMovieCoreDefaultHumanoidRom.chest!.twist!;

describe("twist", () => {
  test("returns a joint's stated axial range", () => {
    assert.equal(twist("chest", CHEST), CHEST);
  });

  test("throws when the table gives the joint no twist", () => {
    assert.throws(() => twist("spine", null), /gives the spine no twist/);
    assert.throws(() => twist("chest", undefined), /gives the chest no twist/);
  });
});
