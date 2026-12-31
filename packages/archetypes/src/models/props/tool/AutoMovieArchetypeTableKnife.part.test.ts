import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeTableKnife } from "./AutoMovieArchetypeTableKnife";

test.each([
  ["eichenlaub", 0.06, [0.0095, 0.225, 0.017]],
  ["robertWelch", 0.13, [0.0095, 0.246, 0.021]],
] as const)("stands the maker's knife %s at its size and mass", (model, kg, size) =>
  assertObjectPart(AutoMovieArchetypeTableKnife.part({ model }), { kg, size }),
);

test("cuts along the straight edge before the round end", () =>
  readObjects({ knife: AutoMovieArchetypeTableKnife.part({ blade: 0.11, bladeWidth: 0.02 }) }, ({ site }) => {
    assertTriple(site("knife", "face").at, [0, 0.225 - 0.055, 0.01], "edge");
    assertTriple(site("knife", "face").along, [0, 1, 0], "along the blade");
    assertTriple(site("knife", "tip").at, [0, 0.205, 0.01], "tip");
  }));
