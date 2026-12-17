import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { PLAYGROUND_BODIES } from "../data/PLAYGROUND_BODIES";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { playgroundTrousers } from "./playgroundTrousers";

const garment: IPlaygroundComposition.IGarment = {
  subject: "trousers",
  kind: "trousers",
  wearer: "p",
};

describe("playgroundTrousers", (): void => {
  it("takes the trousers cut to each body's own measures onto that body", (): void => {
    const refused: Record<string, string[]> = {};
    for (const body of Object.keys(PLAYGROUND_BODIES)) {
      const worn = playgroundTrousers(garment, {
        subject: "p",
        body,
        x: 0,
        z: 0,
        yaw: 0,
        proficiency: "trained",
        actions: [],
      });
      if (!worn.success)
        refused[body] = worn.errors.map(
          (error: { reason: string }): string => error.reason,
        );
    }
    assert.deepEqual(refused, {});
  });

  // Unverified, kept as promises: they need the own-measure cut above to be
  // worn first, and neither the 8 % stretch limit nor the 4 cm ease may be
  // loosened to get there.
  it.todo(
    "refuses a performer wider than the cut for its stretch alone, on axis stretch",
  );
  it.todo(
    "takes the same performer once the trousers are redrafted from its own measures",
  );
});
