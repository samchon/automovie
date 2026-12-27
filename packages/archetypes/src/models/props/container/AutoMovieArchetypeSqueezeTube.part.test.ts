import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSqueezeTube as SqueezeTube } from "./AutoMovieArchetypeSqueezeTube";

test("turns a tube's cap on its nozzle through two turns", () => {
  // The axis of the 25 mm barrel lies on the origin.
  assertObjectPart(SqueezeTube.part({ length: 0.12, kg: 0.05 }), {
    kg: 0.05,
    size: [0.025, 0.025, 0.12],
    foot: -0.0125,
    tolerance: 2e-4,
  });
  readObjects({ tube: SqueezeTube.part({ length: 0.12 }) }, ({ site }) => {
    const quarter = site("tube", "capGrip", { cap: 90 });
    const shut = site("tube", "capGrip");
    assertTriple(shut.at, quarter.at, "middle of the cap");
    assert.ok(Math.abs(shut.out[1] * quarter.out[1] + shut.out[0] * quarter.out[0]) <= 1e-9);
    assertTriple(site("tube", "capGrip", { cap: 720 }).out, shut.out, "after two turns");
    // The paste leaves through the nozzle, which stands still inside the cap.
    assertTriple(site("tube", "face", { cap: 90 }).out, [0, 0, 1], "way of the paste");
    assert.ok(site("tube", "face").at[2] > 0.105 && site("tube", "face").at[2] < 0.12);
  });
});

test("takes the diameter of each maker's tube", () =>
  readObjects(
    {
      alltub19: SqueezeTube.part({ model: "alltub19" }),
      alltub25: SqueezeTube.part(),
      alltub40: SqueezeTube.part({ model: "alltub40" }),
    },
    ({ extent }) => {
      for (const millimetres of [19, 25, 40]) {
        const { min, max } = extent(`alltub${millimetres}`);
        assert.ok(Math.abs(max.x - min.x - millimetres / 1000) <= 3e-4, `${millimetres} mm`);
      }
    },
  ));
