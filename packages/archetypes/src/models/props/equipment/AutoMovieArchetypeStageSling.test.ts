import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeStageSling } from "./AutoMovieArchetypeStageSling";

describe("AutoMovieArchetypeStageSling", (): void => {
  test("builds each drawn sling at its stated weight under its scene id", (): void => {
    for (const seed of [0, 1, 2]) {
      const sling = requireArchetypeFixture(AutoMovieArchetypeStageSling.create({ id: "camp/sling" }, seed));
      const mass: number | undefined = sling.dimensions.mass;
      assert.ok(mass !== undefined && Math.abs(sling.body.mass - mass) <= 1e-12, `${seed} mass`);
      assert.equal(sling.id, "camp/sling");
    }
  });
});
