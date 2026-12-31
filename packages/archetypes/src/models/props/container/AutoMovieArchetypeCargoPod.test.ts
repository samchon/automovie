import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeCargoPod } from "./AutoMovieArchetypeCargoPod";

test("holds the hatch grip off the sloping facet at either depth", () => {
  for (const [width, depth, inset, gap] of [
    [0.5, 0.3, 0.1, 0.039],
    [0.6, 0.4, 0.25, 0.04],
  ] as const) {
    const handle = { ...AutoMovieArchetypeCargoPod.BUILD.handle, inset };
    const { site } = prepareArchetype(AutoMovieArchetypeCargoPod.create({
      ...AutoMovieArchetypeCargoPod.REFERENCE, width, depth, build: { handle },
    }, 7));
    const grip = site("grip");
    // The facet runs from the octagon's 45 degree corner to its front ridge.
    const corner = (1 - inset) * Math.SQRT1_2;
    assertTriple(
      [grip.x, grip.y, grip.z + handle.thickness / 2],
      [corner * width / 2, 0.192, (corner + inset) * depth / 2 + gap],
      "outside of handle",
    );
  }
});
