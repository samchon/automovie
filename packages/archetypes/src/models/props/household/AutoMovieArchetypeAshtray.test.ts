import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { assertDetailNear } from "../../../internal/test/archetypes/assertDetailNear";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeAshtray } from "./AutoMovieArchetypeAshtray";

test("high detail melts the rim of an ashtray between its notches", () => {
  const { wall, notches } = AutoMovieArchetypeAshtray.BUILD;
  const rims = Array.from({ length: notches.count }, (_, i) => `rim-${i}`);
  for (const [diameter, height] of [[0.08, 0.025], [0.22, 0.06]] as const) {
    const points = assertDetailNear(
      (options) => AutoMovieArchetypePart.use(
        AutoMovieArchetypeAshtray.part({ diameter, height, kg: 0.5 }),
        options,
      ),
      ["floor", ...rims],
      0.5 * wall,
    );
    for (const rim of rims) {
      const top = points(rim).filter(({ y }) => Math.abs(y - height) <= 1e-9);
      assert.ok(top.length > 0, rim);
      // Only the crest of the rounded edge reaches the full height.
      for (const { x, z } of top) assert.ok(Math.abs(Math.hypot(x, z) - (diameter - wall) / 2) <= 2e-4, rim);
    }
  }
});

test("notch depths and widths move the ashtray rests independently", () => {
  for (const [diameter, turn, depth] of [[0.16, 20, 0.25], [0.16, 32, 0.25], [0.16, 32, 0.5], [0.2, 32, 0.5]] as const) {
    const notches = { count: 4, turn, depth };
    const size = { diameter, height: 0.05 };
    const params = { ...size, sizes: "specimen", build: { notches }, mass: 0.6 } as const;
    const { site, affordance } = prepareArchetype(AutoMovieArchetypeAshtray.create(params));
    const span = diameter * Math.sin(turn * Math.PI / 360);
    const half = (diameter - 0.005) * Math.SQRT1_2 / 2;
    const y = 0.05 - depth * 0.045;
    const at = site("rest-0");
    assertTriple([at.x, at.y, at.z], [half, y, half], "rest");
    assertNear(affordance("rest-0").depth!, span, "chord");
    assertNear(affordance("rest-0").width!, 0.005, "wall");
    const dish = AutoMovieArchetypeAshtray.part({ ...size, notches, matter: "steel" });
    readObjects({ dish }, (fixture) => {
      assertTriple(fixture.site("dish", "rest-2").at, [-half, y, -half], "opposite notch");
      const ref = { target: "part-model", id: "dish" } as const;
      const solids = fixture.compiler.model.product(ref, { type: "solids" });
      assert.ok(solids.success);
      const cells = Object.values(solids.value).flat();
      assert.ok(cells.length > 0 && cells.every(({ material }) => material === "steel"));
    });
  }
});
