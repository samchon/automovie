import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeStilt } from "./AutoMovieArchetypeStilt";

const gym = GYM_INPUTS.stilt;
const gymPart = {
  height: gym.height,
  width: gym.width,
  length: gym.length,
  poleDiameter: gym.poleDiameter,
  platform: gym.platform,
  strap: gym.strap,
  brace: gym.brace,
  massKg: gym.mass,
} as const satisfies AutoMovieArchetypeStilt.IPartParams;
/** An author's own low, broad stilt for a child, held by hand and not strapped. */
const low = {
  height: 0.25,
  width: 0.14,
  length: 0.22,
  poleDiameter: 0.08,
  platform: 0.04,
  strap: false,
  brace: false,
  massKg: 1.1,
} as const satisfies AutoMovieArchetypeStilt.IPartParams;

describe("AutoMovieArchetypeStilt", (): void => {
  test("stands on its tip with optional foot strap and open-front calf cuff", (): void => {
    const parts = {
      gym: AutoMovieArchetypeStilt.part(gymPart),
      low: AutoMovieArchetypeStilt.part(low),
      closer: AutoMovieArchetypeStilt.part({
        ...gymPart,
        brace: { ...gym.brace, opening: 40 },
      }),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, params] of [
        ["gym", gymPart],
        ["low", low],
      ] as const) {
        assertNear(fixture.extent(key).min.y, 0, `${key} floor`);
        assertNear(fixture.port(key, "foot").at[1], params.height, `${key} foot`);
        assertNear(fixture.port(key, "tip").at[1], 0, `${key} tip`);
        assertNear(fixture.weigh(key).mass, params.massKg, `${key} mass`);
      }

      assert.deepEqual([...fixture.sites("low")].sort(), ["foot", "tip"]);
      const lowExtent = fixture.extent("low");
      assertNear(lowExtent.max.x - lowExtent.min.x, low.width, "low platform width");
      assertNear(lowExtent.max.z - lowExtent.min.z, low.length, "low platform length");
      assertNear(lowExtent.max.y, low.height, "low height");

      assertNear(fixture.port("gym", "calf").at[1], gym.height + gym.brace.height, "calf");
      const gymExtent = fixture.extent("gym");
      assertNear(gymExtent.max.y, gym.height + gym.brace.height + gym.brace.cuffHeight / 2, "top of cuff");
      assert.ok(gymExtent.max.x >= gym.brace.cuff / 2 + gym.brace.wall - 1e-9, "outer cuff wall");
      assertNear(fixture.port("closer", "calf").at[1], gym.height + gym.brace.height, "closer calf");
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
