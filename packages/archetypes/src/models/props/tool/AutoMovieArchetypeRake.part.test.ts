import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeRake as Rake } from "./AutoMovieArchetypeRake";

// The head bar is 30 mm deep, and what works the ground reaches 80 mm before it.
test.each([
  ["rake", 1.1, [0.5, 1.6, 0.11]],
  ["hoe", 1, [0.16, 1.4, 0.11]],
] as const)("stands a %s on its ends with the whole reach forward", (kind, kg, size) =>
  assertObjectPart(Rake.part({ kind }), { kg, size }),
);

test("puts the edge of a deeper hoe on the ground at its reach", () =>
  readObjects(
    { hoe: Rake.part({ kind: "hoe", bladeHeight: 0.14, reach: 0.06 }) },
    ({ site, extent }) => {
      assertTriple(site("hoe", "face").at, [0, 0, 0.015 + 0.06], "edge");
      const { min, max } = extent("hoe");
      assertTriple([min.y, max.z, max.y], [0, 0.075, 1.4], "the blade ends where the site is");
    },
  ));
