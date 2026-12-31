import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCargoPod } from "./AutoMovieArchetypeCargoPod";

test("swings a pod's hatch out of its front", () => {
  // The bar's axis stands 4 cm before the hatch and is 14 mm thick.
  assertObjectPart(AutoMovieArchetypeCargoPod.part(), { kg: 1, size: [0.5, 0.4, 0.3 + 0.047], tolerance: 2e-4 });
  readObjects({ pod: AutoMovieArchetypeCargoPod.part() }, ({ site }) => {
    // The shell stands between 0.096 m and 0.288 m, and the hatch turns at its right edge.
    assertTriple(site("pod", "grip").at, [0.2, 0.192, 0.19], "shut");
    assertTriple(site("pod", "grip", { hatch: 90 }).at, [-0.25 - 0.04, 0.192, 0.15 + 0.45], "open");
    assertTriple(site("pod", "mouth", { hatch: 90 }).at, [0, 0.192, 0.15], "opening");
    assertTriple(site("pod", "top").at, [0, 0.4, 0], "cap");
  });
});

test("weighs a pod by its matter and opens it as far as its author says", () =>
  readObjects(
    { plastic: AutoMovieArchetypeCargoPod.part({ width: 0.8 }), metal: AutoMovieArchetypeCargoPod.part({ width: 0.8, matter: "aluminium", opening: 150 }) },
    ({ weigh, site }) => {
      // Aluminium is 2712 / 925 times as heavy as polypropylene.
      assert.ok(Math.abs(weigh("metal").mass / weigh("plastic").mass - 2712 / 925) <= 1e-9);
      assert.ok(site("metal", "grip", { hatch: 150 }).at[0] < -0.8);
      assert.throws(() => site("plastic", "grip", { hatch: 150 }));
    },
  ));
