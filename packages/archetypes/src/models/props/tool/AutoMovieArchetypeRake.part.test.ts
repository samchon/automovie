import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { buildPart } from "../../../internal/test/archetypes/buildPart";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeRake } from "./AutoMovieArchetypeRake";

// The head bar is 30 mm deep, and what works the ground reaches 80 mm before it.
test.each([
  ["rake", 1.1, [0.5, 1.6, 0.11]],
  ["hoe", 1, [0.16, 1.4, 0.11]],
] as const)("stands a %s on its ends with the whole reach forward", (kind, kg, size) =>
  assertObjectPart(AutoMovieArchetypeRake.part({ kind }), { kg, size }),
);

test("leaves the grip and head when a comb count is refused", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const tines of [1, 2.5, 0x1_0000_0000]) {
      const result = buildPart(compiler, AutoMovieArchetypeRake.part({ tines }));
      assert.deepEqual(result.told, [["tines", tines]]);
      assert.deepEqual(result.sites, ["grip"]);
      assert.ok(result.parts.some((id) => id.includes("head")));
      assert.ok(result.parts.every((id) => !id.includes("tine")));
    }
  } finally {
    compiler.close();
  }
});

test("puts the edge of a deeper hoe on the ground at its reach", () =>
  readObjects(
    { hoe: AutoMovieArchetypeRake.part({ kind: "hoe", bladeHeight: 0.14, reach: 0.06 }) },
    ({ site, extent }) => {
      assertTriple(site("hoe", "face").at, [0, 0, 0.015 + 0.06], "edge");
      const { min, max } = extent("hoe");
      assertTriple([min.y, max.z, max.y], [0, 0.075, 1.4], "the blade ends where the site is");
    },
  ));
