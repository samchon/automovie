import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "../../physics/AutoMovieEnginePhysicalDisturbanceResponse";
import { plantedPhysicalDisturbanceResponse } from "./plantedPhysicalDisturbanceResponse";

describe("plantedPhysicalDisturbanceResponse", () => {
  test("reads the latest contact's feet from the placed feet", () => {
    const placed = ["a", "b", "c"].map((bone) => ({ bone }));
    const scope = {
      placed,
      contacts: [
        { start: 0, feet: [0, 1], outlines: [] },
        { start: 1, feet: [2, 0], outlines: [] },
      ],
    } as unknown as AutoMovieEnginePhysicalDisturbanceResponse.IResponse;
    const feet = plantedPhysicalDisturbanceResponse(scope);
    assert.equal(feet.length, 2);
    assert.equal(feet[0], placed[2]);
    assert.equal(feet[1], placed[0]);
  });
});
