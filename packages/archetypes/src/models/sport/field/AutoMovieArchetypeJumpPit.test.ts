import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SPORT_INPUTS } from "../../../executable/cases/internal/SPORT_INPUTS";
import { AutoMovieArchetypeJumpPit } from "./AutoMovieArchetypeJumpPit";

describe("AutoMovieArchetypeJumpPit", (): void => {
  test("gives in the sand as it was measured, and in the board never", (): void => {
    const sand = {
      area: 0.01,
      readings: [{ load: 400, depth: 0.03 }],
      greatest: 0.2,
      source: "authored reading for this test",
    } as const;
    for (const given of [undefined, sand]) {
      const { parts } = AutoMovieArchetypeJumpPit.create({
        location: {
          file: "src/models/sport/field/AutoMovieArchetypeJumpPit.test.ts",
          line: 17,
          column: 51,
        },
        ...SPORT_INPUTS.jumpPit,
        kind: "longJump",
        sand: given,
      });
      assert.deepEqual(
        parts.map(({ id, yields }) => [id, yields]),
        [
          ["board", undefined],
          ["sand", given === undefined ? undefined : { type: "squeeze", ...sand }],
        ],
      );
    }
  });
});
