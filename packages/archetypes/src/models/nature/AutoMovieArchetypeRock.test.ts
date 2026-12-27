import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { prepareDrawnSurface } from "../../internal/test/archetypes/prepareDrawnSurface";
import { AutoMovieArchetypeRock as Rock } from "./AutoMovieArchetypeRock";

test("Rock selects a detailed irregular stone without changing physical parts", () => {
  assertDetailSelection(
    (options) =>
      Rock.create({ kind: "boulder", form: "irregular", outline: "0123456789abcdef", ...options }, 1),
    "stone",
    [],
  );
});

test("a cut stone keeps its base, grip aperture and two distinct supporting faces", () => {
  for (const outline of ["0123456789abcdef", "0000000000000001"]) {
    const diameter: number = 0.18;
    const breadth: number = 0.12;
    const stone = prepareDrawnSurface(Rock.create({
      kind: "cobble", form: "irregular", outline, source: "specimen",
      diameter, breadth, height: 0.09, gravity: 2.7, detail: "high",
    }, 1));
    const xs = stone.points.map(({ x }) => x);
    const ys = stone.points.map(({ y }) => y);
    const zs = stone.points.map(({ z }) => z);
    assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - diameter) < 1e-10);
    assert.ok(Math.abs(Math.max(...zs) - Math.min(...zs) - breadth) < 1e-10);
    assert.equal(stone.affordance("grip").aperture, breadth);
    assert.ok(Math.abs(Math.min(...ys)) < 1e-10);
    assert.ok(Math.abs(Math.max(...ys) - 0.09) < 1e-10);
    assert.ok(stone.distance(stone.site("top")) < 1e-10);
    assert.ok(stone.distance(stone.site("side")) < 1e-10);
  }
});

test("Rock leaves a stone worn to a ball the same in high detail", () => {
  const ball = { kind: "cobble", form: "ball" } as const;
  assert.deepEqual(Rock.create({ ...ball, detail: "high" }, 1), Rock.create(ball, 1));
});
