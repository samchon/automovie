import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLadle as Ladle } from "./AutoMovieArchetypeLadle";

test("stands a ladle on its hook with its bowl open to the front", () => {
  assertObjectPart(Ladle.part(), { kg: 0.218, size: [undefined, 0.32, undefined], tolerance: 1e-4 });
  readObjects({ ladle: Ladle.part() }, ({ site, extent }) => {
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
    { big: Ladle.part({ length: 0.45, bowl: 0.12, gripDiameter: 0.012, hook: 0.03 }) },
    ({ site, extent }) => {
      const { min, max } = extent("big");
      assert.ok(Math.abs(min.y) <= 1e-4 && Math.abs(max.y - 0.45) <= 1e-4, `${min.y} ${max.y}`);
      assertTriple(site("big", "hook").at, [0, 0.006, -0.03], "hook");
    },
  ));
