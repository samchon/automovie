import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeClimbingRope } from "./AutoMovieArchetypeClimbingRope";

const { mass: gymMass, ...gymRest } = GYM_INPUTS.climbingRope;
const gym = { ...gymRest, massKg: gymMass } as const;
const thin = { anchor: 7.2, length: 6.5, diameter: 0.028, massKg: 5 } as const;

describe("AutoMovieArchetypeClimbingRope", (): void => {
  test("hangs a rope of any size from its anchor and swings to and fro and sideways", (): void => {
    const parts = {
      gym: AutoMovieArchetypeClimbingRope.part(gym),
      thin: AutoMovieArchetypeClimbingRope.part(thin),
      floor: AutoMovieArchetypeClimbingRope.part({ ...gym, length: 6.5 }),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, params] of [["gym", gym], ["thin", thin]] as const) {
        const ext = fixture.extent(key);
        assertNear(ext.max.y, params.anchor, `${key} anchor`);
        assertNear(ext.min.y, params.anchor - params.length, `${key} free end`);
        assertNear(fixture.port(key, "line").at[1], params.anchor - params.length / 2, `${key} middle`);
        assertNear(fixture.weigh(key).mass, params.massKg, `${key} mass`);
        const half = params.length / 2;
        const forward = fixture.port(key, "line", { swing: 30 }).at;
        assertNear(forward[1], params.anchor - half * Math.cos(Math.PI / 6), `${key} swing y`);
        assertNear(forward[2], -half / 2, `${key} swing z`);
        const aside = fixture.port(key, "line", { sway: 30 }).at;
        assertNear(aside[1], params.anchor - half * Math.cos(Math.PI / 6), `${key} sway y`);
        assertNear(aside[0], half / 2, `${key} sway x`);
      }

      const floorExt = fixture.extent("floor");
      assertNear(floorExt.min.y, 0, "tail lies on the floor");
      assertNear(floorExt.max.y, gym.anchor, "hung from anchor");
      assert.ok(floorExt.max.z > 0.5, "excess tail lies along +Z");
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
