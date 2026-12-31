import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLadle } from "./AutoMovieArchetypeLadle";

test("stands a ladle on its hook with its bowl open to the front", () => {
  assertObjectPart(AutoMovieArchetypeLadle.part(), { kg: 0.218, size: [undefined, 0.32, undefined], tolerance: 1e-4 });
  readObjects({ ladle: AutoMovieArchetypeLadle.part() }, ({ site, extent }) => {
    const face = site("ladle", "face");
    assertTriple(face.at, [0, 0.275, 0], "middle of the bowl");
    assertTriple(face.out, [0, 0, 1], "the bowl opens to the front");
    assertTriple(site("ladle", "grip").at, [0, 0.23 - 0.06, 0], "hold under the bowl");
    // The wire of 9.5 mm turns back behind the handle on a radius of 1.25 wires.
    const hook = site("ladle", "hook");
    assertTriple(hook.at, [0, 0.00475, -0.011875], "lowest place of the wire");
    assertTriple(hook.out, [0, 1, 0], "inside of the hook");
    // The bowl is half as deep as it is wide and reaches farther back than the hook.
    assert.ok(Math.abs(extent("ladle").min.z + 0.045) <= 1e-9, "depth of the bowl");
  });
});

test("keeps the hook of a ladle on the ground in any size", () =>
  readObjects(
    { big: AutoMovieArchetypeLadle.part({ length: 0.45, bowl: 0.12, gripDiameter: 0.012, hook: 0.03 }) },
    ({ site, extent }) => {
      const { min, max } = extent("big");
      assert.ok(Math.abs(min.y) <= 1e-4 && Math.abs(max.y - 0.45) <= 1e-4, `${min.y} ${max.y}`);
      assertTriple(site("big", "hook").at, [0, 0.006, -0.03], "hook");
    },
  ));

test.each([
  // Depth, sheet, diameter, grip length, rim height, grip height.
  [0.08, 0.002, 0.12, 0.14, 0.39, 0.26],
  [0.08, 0.003, 0.12, 0.14, 0.39, 0.26],
  [0.09, 0.003, 0.12, 0.14, 0.39, 0.26],
  [0.08, 0.002, 0.14, 0.14, 0.38, 0.24],
  [0.08, 0.002, 0.12, 0.18, 0.39, 0.24],
] as const)("draws a %d m deep bowl from %d m sheet, span %d m and grip %d m", (
  bowlDepth, sheet, bowl, gripLength, rimY, gripY,
) => {
  const ladle = AutoMovieArchetypeLadle.part({
    length: 0.45, bowl, bowlDepth, sheet, gripDiameter: 0.012, hook: 0.03,
    gripLength,
  });
  readObjects({ ladle }, ({ compiler, extent, site }) => {
    const ref = { type: "reference", target: "part-model", id: "ladle" } as const;
    const sites = requireArchetypeFixture(compiler.model.product(ref, { type: "affordances" }));
    const face = sites.find(({ id }) => id === "face");
    assert.ok(face?.surface?.type === "patch");
    const rim = face.surface.outline;
    assert.ok(rim.length >= 3);
    for (const { x, z } of rim) assertNear(Math.hypot(x, z), bowl / 2 - sheet, "clear mouth");
    assertTriple(site("ladle", "face").at, [0, rimY, 0], "rim centre");
    assertTriple(site("ladle", "grip").at, [0, gripY, 0], "grip below the rim");
    assertTriple(site("ladle", "hook").at, [0, 0.006, -0.03], "wire at rest");
    assertNear(extent("ladle").min.z, -bowlDepth, "the bowl clears the return of the hook");
  });
});
