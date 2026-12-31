import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCarryBasket } from "./AutoMovieArchetypeCarryBasket";

test("folds a basket's handle down to its right side", () => {
  // The two ends of the bail stand 25 mm outside the 26 cm body.
  assertObjectPart(AutoMovieArchetypeCarryBasket.part(), {
    kg: 0.55,
    size: [0.25, 0.18 + 0.12 + 0.0125, 0.31],
    tolerance: 5e-4,
  });
  readObjects({ basket: AutoMovieArchetypeCarryBasket.part({ fold: 90 }) }, ({ site }) => {
    assertTriple(site("basket", "grip").at, [0, 0.3, 0], "upright");
    assertTriple(site("basket", "grip", { fold: 90 }).at, [-0.12, 0.18, 0], "down");
    assertTriple(site("basket", "inside", { fold: 90 }).at, [0, 0.012, 0], "floor");
  });
});

test("has the sizes of the other published basket and its own weight", () => {
  const large = AutoMovieArchetypeCarryBasket.part({ model: "risatorp42" });
  readObjects({ large, small: AutoMovieArchetypeCarryBasket.part() }, ({ extent, weigh }) => {
    const { min, max } = extent("large");
    assert.ok(Math.abs(max.x - min.x - 0.42) <= 1e-6 && Math.abs(max.y - 0.3625) <= 5e-4);
    assert.ok(weigh("large").mass > 1.3 * weigh("small").mass);
  });
});
