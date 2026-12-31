import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeScrewdriver } from "./AutoMovieArchetypeScrewdriver";

// 8 1/4 inches long and a quarter of a pound.
test.each(["cross", "slot"] as const)("stands a %s screwdriver on its butt", (tip) =>
  assertObjectPart(AutoMovieArchetypeScrewdriver.part({ tip }), {
    kg: 0.1134,
    size: [0.035, 8.25 * 0.0254, 0.035],
  }),
);

test("holds below the shank and drives at the end of it", () =>
  readObjects({ driver: AutoMovieArchetypeScrewdriver.part({ length: 0.25, blade: 0.08 }) }, ({ site }) => {
    assertTriple(site("driver", "face").at, [0, 0.25, 0], "point");
    assertTriple(site("driver", "grip").at, [0, 0.17 - 0.06, 0], "hold");
  }));
