import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeComputerMouse as Mouse } from "./AutoMovieArchetypeComputerMouse";

test("clicks one mouse button and leaves the other one", () =>
  readObjects({ mouse: Mouse.part() }, ({ site, weigh, extent }) => {
    const { mass } = weigh("mouse");
    assert.ok(Math.abs(mass - 0.09) <= 1e-9, `${mass} kg`);
    const { min, max } = extent("mouse");
    // The boxes of the low form end a hundredth of the length before the nose.
    assertTriple(
      [max.x - min.x, max.y - min.y, max.z - min.z],
      [0.064, 0.036, 0.11],
      "size",
      1.2e-3,
    );
    // Under the finger the plate's top has 0.62 of the height, over a gap of one click.
    const [x, y, z] = [0.01536, 0.02332, 0.0396];
    const clicked = { leftButton: 0.001 };
    assertTriple(site("mouse", "leftButton").at, [x, y, z], "left at rest");
    assertTriple(site("mouse", "leftButton", clicked).at, [x, y - 0.001, z], "left clicked");
    assertTriple(site("mouse", "rightButton", clicked).at, [-x, y, z], "right stays");
  }));

test("rolls the mouse wheel forward about its axle", () =>
  readObjects({ mouse: Mouse.part() }, ({ site }) => {
    // The axle stands three quarters of the wheel's 12 mm below the plates.
    const [y, z] = [0.01828, 0.0275];
    assertTriple(site("mouse", "scrollWheel").at, [0, y + 0.012, z], "rim at rest");
    const rolled = site("mouse", "scrollWheel", { scrollWheel: 90 });
    assertTriple(rolled.at, [0, y, z + 0.012], "rim rolled");
    assertTriple(rolled.out, [0, 0, 1], "rim looks to the front");
    for (const [name, at, out] of [
      ["grip", [0, 0.018, -0.011], [0, 1, 0]],
      ["palmRest", [0, 0.036, -0.0165], [0, 1, 0]],
      ["baseSlide", [0, 0, 0], [0, -1, 0]],
    ] as const) {
      const read = site("mouse", name, { scrollWheel: 90 });
      assertTriple(read.at, at, `${name} place`);
      assertTriple(read.out, out, `${name} way`);
    }
  }));

test("lays the mousepad flat under a mouse", () =>
  assertObjectPart(Mouse.part({ kind: "mousepad" }), {
    kg: 0.12,
    size: [0.25, 0.004, 0.21],
  }));

test("weighs an author's own mousepad by its cloth and foam", () =>
  readObjects(
    { pad: Mouse.part({ kind: "mousepad", padWidth: 0.3, padDepth: 0.25, padThickness: 0.003 }) },
    ({ weigh, site }) => {
      // 0.225 litres at 570 kg/m3.
      const { mass } = weigh("pad");
      assert.ok(Math.abs(mass - 0.12825) <= 1e-9, `${mass} kg`);
      assertTriple(site("pad", "padTop").at, [0, 0.003, 0], "face");
    },
  ));
