import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeMattress } from "./AutoMovieArchetypeMattress";

for (const [size, width, thickness] of [
  ["single", 0.9, 0.16],
  ["double", 1.35, 0.24],
] as const)
  test(`the ${size} mattress is fullest halfway between two inset faces`, () => {
    const part = AutoMovieArchetypeMattress.part({ mass: 20, size, thickness });
    assertPartDetail(part, {
      ports: ["top", "leftSide", "rightSide"],
      label: `mattress-${size}`,
    });
    readPart(part, (mattress) => {
      mattress.spans([-width / 2, 0, -0.95], [width / 2, thickness, 0.95]);
      assertNear(mattress.port("top").at[1], thickness, "sleeping surface");
      assertNear(mattress.port("leftSide").at[0], width / 2, "left seat");
      assertNear(mattress.port("rightSide").at[0], -width / 2, "right seat");
    });
  });

test("a yielding or lifting mattress preserves its deformable surface and contacts", () => {
  const common = { size: "double", mass: 20, thickness: 0.2 } as const;
  const squeeze = {
    type: "squeeze",
    area: 0.02,
    greatest: 0.06,
    readings: [{ load: 200, depth: 0.04 }],
    source: "Synthetic indentation for this test",
  } as const;
  readPart(AutoMovieArchetypeMattress.part({ ...common, footLift: 0.125 }), (lifting) => {
    for (const grip of ["frontLeftGrip", "frontRightGrip"] as const)
      assert.ok(lifting.port(grip, { footLift: 5 }).at[1] > lifting.port(grip).at[1]);
  });
  const fixture = openPartFixture({
    low: { part: AutoMovieArchetypeMattress.part({ ...common, squeeze }), detail: "low" },
    high: { part: AutoMovieArchetypeMattress.part({ ...common, squeeze }), detail: "high" },
  });
  try {
    assert.deepEqual(fixture.weigh("high"), fixture.weigh("low"));
    const yields = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "high" },
        { type: "yields" },
      ),
    );
    const values = Object.values(yields);
    assert.ok(values.length >= 1);
    for (const entry of values) assert.deepEqual(entry, squeeze);
  } finally {
    fixture.close();
  }
});
