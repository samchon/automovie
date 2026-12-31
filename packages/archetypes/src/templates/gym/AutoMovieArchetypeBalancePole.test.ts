import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeBalancePole } from "./AutoMovieArchetypeBalancePole";

const { mass: gymMass, ...gymRest } = GYM_INPUTS.balancePole;
const gym = { ...gymRest, massKg: gymMass } as const;
/** An author's own long, thin pole for the high wire, whose ends hang. */
const high = { length: 9, grip: 0.9, hand: 0.1, diameter: 0.045, massKg: 15, drop: 0.7 } as const;

describe("AutoMovieArchetypeBalancePole", (): void => {
  test("lies along X with a hand at each side of its middle, straight or bowed", (): void => {
    const straight = AutoMovieArchetypeBalancePole.part(gym);
    const bowed = AutoMovieArchetypeBalancePole.part(high);
    const fixture = openPartFixture({ straight, bowed });
    try {
      for (const [key, params] of [["straight", gym], ["bowed", high]] as const) {
        for (const [id, side] of [["leftGrip", 1], ["rightGrip", -1]] as const) {
          const at = fixture.port(key, id).at;
          assertNear(at[0], side * params.grip / 2, `${key} ${id}`);
          assertNear(at[1], 0, `${key} ${id} axis`);
        }
        assertNear(fixture.weigh(key).mass, params.massKg, `${key} mass`);
      }

      const sExt = fixture.extent("straight");
      assertNear(sExt.max.x - sExt.min.x, gym.length, "straight length");
      assertNear(sExt.max.y - sExt.min.y, gym.diameter, "straight diameter");

      const bExt = fixture.extent("bowed");
      const radius = high.diameter / 2;
      assertNear(bExt.max.y, radius, "level between hands");
      assert.ok(bExt.min.y <= -high.drop && bExt.min.y >= -high.drop - radius, `${bExt.min.y}`);
      assertNear(bExt.max.x, -bExt.min.x, "even to both sides");
      const com = fixture.weigh("bowed").centre;
      assert.ok(com[1] < 0 && com[1] > -high.drop, `CoM y ${com[1]}`);
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ straight, bowed }, new Set(["bowed"]));
  });
});
