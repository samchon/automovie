import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeScissors } from "./AutoMovieArchetypeScissors";

// Eight inches from tip to bow, two rings of 22 mm with a rim of 4 mm side by side.
test.each(["right", "left"] as const)("lays scissors for the %s hand flat and shut", (handedness) =>
  assertObjectPart(AutoMovieArchetypeScissors.part({ handedness }), {
    kg: 0.08,
    size: [0.06, undefined, 8 * 0.0254],
    foot: -0.003,
  }),
);

test("opens the thumb's half about the pivot while the finger's half and the tip stay", () =>
  readObjects({ own: AutoMovieArchetypeScissors.part({ length: 0.18, blade: 0.08, opening: 45 }) }, ({ site }) => {
    const shank: number = 0.18 - 0.08 - 0.03;
    for (const pivot of [0, 45]) {
      const turn: number = (pivot * Math.PI) / 180;
      const at = (name: string) => site("own", name, { pivot }).at;
      assertTriple(at("tip"), [0, 0, 0.08], "tip");
      assertTriple(at("cutEdge"), [0.002, 0, 0.04], "cut");
      assertTriple(at("fingerRing"), [0.015, -0.001, -shank - 0.015], "finger");
      assertTriple(
        at("thumbRing"),
        [
          -0.015 * Math.cos(turn) - (shank + 0.015) * Math.sin(turn),
          0.001,
          0.015 * Math.sin(turn) - (shank + 0.015) * Math.cos(turn),
        ],
        "thumb",
      );
    }
    assert.throws(() => site("own", "tip", { pivot: 46 }));
  }));
