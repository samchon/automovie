import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBroom } from "./AutoMovieArchetypeBroom";

test.each([
  ["stiff", {}],
  ["leaning", { lean: 20 }],
] as const)("stands a broom with %s bristles on them", (_, params) =>
  assertObjectPart(AutoMovieArchetypeBroom.part(params), { kg: 0.7, size: [0.3, 1.56, 0.05] }),
);

test("leans the bristles at the block and leaves both hands where they are", () =>
  readObjects({ broom: AutoMovieArchetypeBroom.part({ bristle: 0.05, lean: 20 }) }, ({ site }) => {
    for (const lean of [-20, 20]) {
      const turn: number = (lean * Math.PI) / 180;
      assertTriple(
        site("broom", "face", { lean }).at,
        [0, 0.05 - 0.05 * Math.cos(turn), -0.05 * Math.sin(turn)],
        "bristle ends",
      );
      assertTriple(site("broom", "upperGrip", { lean }).at, [0, 1.16, 0], "upper hand");
      assertTriple(site("broom", "lowerGrip", { lean }).at, [0, 0.86, 0], "lower hand");
    }
  }));

test("weighs an author's own broom by its wood and its bristles", () => {
  const own = { width: 0.4, headHeight: 0.1, headDepth: 0.06, bristle: 0.06, length: 1.3 } as const;
  readObjects({ broom: AutoMovieArchetypeBroom.part({ ...own, shaftDiameter: 0.03 }) }, ({ weigh }) =>
    assertRoundMass(
      // Beech over tufts that are mostly room.
      weigh("broom").mass - 0.4 * 0.06 * (0.04 * 800 + 0.06 * 155),
      800 * Math.PI * 0.015 * 0.015 * (1.3 - 0.1),
    ),
  );
});
