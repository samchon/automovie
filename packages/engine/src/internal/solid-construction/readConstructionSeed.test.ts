import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieConstructionSeed } from "@automovie/interface";


import { readConstructionSeed } from "./readConstructionSeed";

describe("readConstructionSeed", () => {
  test("reads a historical point seed's [station, phase] pairs as chart points", () => {
    const historical = { type: "point", partFace: "arm", hostFace: "torso", part: [0.1, 2], host: [0.3, 4] } as unknown as IAutoMovieConstructionSeed;
    assert.deepEqual(readConstructionSeed(historical), {
      type: "point",
      partFace: "arm",
      hostFace: "torso",
      part: { station: 0.1, phase: 2 },
      host: { station: 0.3, phase: 4 },
    });
  });

  test("returns a current point seed itself", () => {
    const seed: IAutoMovieConstructionSeed = {
      type: "point",
      partFace: "arm",
      hostFace: "torso",
      part: { station: 0.1, phase: 2 },
      host: { station: 0.3, phase: 4 },
    };
    assert.equal(readConstructionSeed(seed), seed);
  });
});
