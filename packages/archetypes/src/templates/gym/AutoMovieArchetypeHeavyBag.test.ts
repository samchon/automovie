import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeHeavyBag } from "./AutoMovieArchetypeHeavyBag";

const { mass: gymMass, ...gymRest } = GYM_INPUTS.heavyBag;
const gym = { ...gymRest, massKg: gymMass } as const;
const banana = {
  height: 1.83,
  diameter: 0.3,
  massKg: 52,
  chain: { length: 0.45, diameter: 0.012, mass: 2.4, strands: 3 },
} as const;

describe("AutoMovieArchetypeHeavyBag", (): void => {
  test("hangs a bag under its hook and swings, sways and twists about a fixed hook", (): void => {
    const parts = {
      gym: AutoMovieArchetypeHeavyBag.part(gym),
      banana: AutoMovieArchetypeHeavyBag.part(banana),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, params, above] of [
        ["gym", gym, 0],
        ["banana", banana, banana.chain.length],
      ] as const) {
        const ext = fixture.extent(key);
        assertNear(ext.min.y, -above - params.height, `${key} bottom`);
        assertNear(fixture.weigh(key).mass, params.massKg, `${key} mass`);
        const rest = fixture.port(key, "target").at;
        assertNear(rest[1], -above - params.height / 2, `${key} target y`);
        assertNear(rest[2], params.diameter / 2, `${key} target z`);
        assert.ok(fixture.port(key, "target", { swing: 30 }).at[2] < rest[2], `${key} swing`);
        assert.ok(fixture.port(key, "target", { sway: 30 }).at[0] > rest[0], `${key} sway`);
        const turned = fixture.port(key, "target", { twist: 90 }).at;
        assertNear(turned[0], params.diameter / 2, `${key} twist x`);
        assertNear(turned[1], rest[1], `${key} twist y`);
        for (const hinge of ["swing", "sway", "twist"]) {
          const h = fixture.port(key, "hook", { [hinge]: 30 }).at;
          assertNear(Math.hypot(h[0], h[1], h[2]), 0, `${key} hook fixed under ${hinge}`);
        }
      }
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
