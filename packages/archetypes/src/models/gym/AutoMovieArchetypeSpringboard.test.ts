import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeSpringboard } from "./AutoMovieArchetypeSpringboard";

const gym = GYM_INPUTS.springboard;
/** An author's own short, low board on three rows of four springs. */
const junior = {
  length: 0.9,
  width: 0.5,
  height: 0.15,
  front: 0.04,
  crest: 0.6,
  arch: 0.02,
  deck: 0.02,
  base: 0.01,
  baseLength: 0.7,
  spring: 0.05,
  massKg: 14,
  springs: 4,
  rows: [0.6, 0.8, 1],
  press: 6,
} as const satisfies AutoMovieArchetypeSpringboard.IPartParams;

describe("AutoMovieArchetypeSpringboard", (): void => {
  test("rises from its run-up edge to a level crest and turns down under press", (): void => {
    const parts = {
      gym: AutoMovieArchetypeSpringboard.part({ massKg: gym.mass }),
      junior: AutoMovieArchetypeSpringboard.part(junior),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, size] of [
        ["gym", { length: 1.2, width: 0.6, height: 0.2, crest: 0.85, mass: gym.mass }],
        ["junior", { length: junior.length, width: junior.width, height: junior.height, crest: junior.crest, mass: junior.massKg }],
      ] as const) {
        const extent = fixture.extent(key);
        assertNear(extent.min.y, 0, `${key} floor`);
        assert.ok(Math.abs(extent.max.y - size.height) < 1e-3, `${key} top height`);
        assertNear(extent.max.z - extent.min.z, size.length, `${key} length`);
        assertNear(extent.max.x - extent.min.x, size.width, `${key} width`);
        assertNear(fixture.port(key, "top").at[1], size.height, `${key} landing height`);
        assertNear(fixture.port(key, "top").at[2], size.crest - size.length / 2, `${key} landing at crest`);
        assertNear(fixture.weigh(key).mass, size.mass, `${key} mass`);
      }

      const angle = (6 * Math.PI) / 180;
      const pressed = fixture.port("junior", "top", { press: 6 }).at;
      assertNear(pressed[1], 0.04 + 0.11 * Math.cos(angle) - 0.6 * Math.sin(angle), "crest goes down");
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
