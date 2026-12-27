import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_FACE_MOTIONS } from "./HUMAN_FACE_MOTIONS";

describe("HUMAN_FACE_MOTIONS", (): void => {
  test("moves the middle of a face straight ahead or up when both sides move together", (): void => {
    for (const [name, { sides, shifts }] of Object.entries(HUMAN_FACE_MOTIONS))
      if (sides !== "each")
        for (const place of ["glabella", "forehead", "noseTip", "noseBase", "upperEdge", "upperBorder", "lowerEdge", "lowerBorder", "sublabial", "chin"] as const)
          assert.equal(shifts[place]?.[2] ?? 0, 0, `${name} ${place}`);
  });
});
