import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { assertDrawnBounds } from "../../internal/test/archetypes/assertDrawnBounds";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeMattress } from "./AutoMovieArchetypeMattress";

for (const [size, width, thickness] of [["single", 0.9, 0.16], ["double", 1.35, 0.24]] as const)
  test(`the ${size} mattress is fullest halfway between two inset faces`, () => {
    const detail = assertDetailSelection((options) => AutoMovieArchetypeMattress.create({
      ...options, mass: 20, size, thickness,
    }), "mattress", []);
    assertDrawnBounds(detail, "mattress", [-width / 2, 0, -0.95], [width / 2, thickness, 0.95]);
    const { site } = prepareArchetype(detail.high);
    assertNear(site("top").y, thickness, "sleeping surface");
    assertNear(site("leftSide").x, width / 2, "left seat");
    assertNear(site("rightSide").x, -width / 2, "right seat");
    const points = detail.after("mattress");
    for (const ratio of [0, 0.19, 0.5, 0.81, 1]) {
      const band = points.filter((p) => Math.abs(p.y - thickness * ratio) < 1e-9);
      const inset = ratio === 0.5 ? 0 : ratio === 0 || ratio === 1 ? 0.18 : 0.03;
      assertNear(Math.max(...band.map((p) => p.x)), width / 2 - inset * thickness, "ticking");
    }
  });

test("a yielding or lifting mattress keeps its own deformable surface at high detail", () => {
  const create = AutoMovieArchetypeMattress.create;
  const common = { size: "double", mass: 20, thickness: 0.2 } as const;
  const squeeze = {
    type: "squeeze", area: 0.02, greatest: 0.06, readings: [{ load: 200, depth: 0.04 }],
    source: "Synthetic indentation for this test",
  } as const;
  for (const extra of [{ footLift: 0.125 }, { squeeze }]) {
    const params = { ...common, ...extra };
    const high = create({ ...params, detail: "high" });
    assert.deepEqual(high, create({ ...params, detail: "low" }));
    assert.deepEqual(high, create(params));
    assert.equal(high.drawings, undefined);
    const { site } = prepareArchetype(high);
    if (extra.footLift !== undefined)
      for (const grip of ["frontLeftGrip", "frontRightGrip"] as const)
        assert.ok(site(grip, { footLift: [1] }).y > site(grip).y);
    else assert.deepEqual(high.parts[0]!.yields, squeeze);
  }
});
