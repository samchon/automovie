import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeOx } from "../../templates/animals/AutoMovieArchetypeOx";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../templates/animals/AutoMovieArchetypeQuadrupedEquipment";
import { asPartCase } from "./internal/asPartCase";

const HOOK: AutoMovieArchetypeQuadrupedEquipment.IHook = {
  radius: 0.01,
  opening: 0.06,
  depth: 0.08,
};
const YOKE: AutoMovieArchetypeQuadrupedEquipment.IYoke = {
  width: 0.8,
  radius: 0.04,
  neckAt: 0.3,
  clearance: 0.01,
  hook: HOOK,
};
const PACK: AutoMovieArchetypeQuadrupedEquipment.IPack = {
  length: 0.5,
  width: 0.3,
  thickness: 0.06,
  railRadius: 0.02,
  clearance: 0.005,
  hook: HOOK,
};

describe("an ox's yoke and pack", (): void => {
  test("fits the yoke's bearing along the pitched neck", () => {
    const ox = AutoMovieArchetypeOx.part({
      ...AutoMovieArchetypeOx.REFERENCE, massKg: 450, equipment: { yoke: YOKE },
    });
    const { dimensions } = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(asPartCase("case", ox))).model;
    const horizontal = dimensions.yokeStart! * Math.cos(dimensions.neckPitch! * Math.PI / 180);
    assertNear(horizontal, YOKE.radius + YOKE.clearance, "bearing and clearance");
  });

  test("adds the yoke's hitch and pack's load hooks symmetrically and shifts poll with longer rig.neck", (): void => {
    const fixture = openPartFixture({
      bare: AutoMovieArchetypeOx.part({ massKg: 450 }),
      equipped: AutoMovieArchetypeOx.part({
        massKg: 450,
        equipment: { yoke: YOKE, pack: PACK },
      }),
      longNeck: AutoMovieArchetypeOx.part({
        massKg: 450,
        rig: {
          ...AutoMovieArchetypeOx.REFERENCE.rig,
          neck: AutoMovieArchetypeOx.REFERENCE.rig.neck + 0.05,
        },
      }),
    });
    try {
      const bareSites = fixture.sites("bare");
      const equippedSites = fixture.sites("equipped");
      for (const id of ["hitch", "leftLoad", "rightLoad"] as const) {
        assert.ok(equippedSites.includes(id), `equipped has ${id}`);
        assert.ok(!bareSites.includes(id), `bare lacks ${id}`);
      }
      assertNear(fixture.port("equipped", "hitch").at[0], 0, "yoke hitch centered");
      const left = fixture.port("equipped", "leftLoad").at;
      const right = fixture.port("equipped", "rightLoad").at;
      assert.ok(left[0] > 0, "leftLoad on +X");
      assertNear(left[0], -right[0], "loads mirrored in X");
      assertNear(left[1], right[1], "loads level in Y");
      assertNear(fixture.weigh("equipped").mass, 450, "equipped mass");

      assert.ok(
        fixture.port("longNeck", "poll").at[2] > fixture.port("bare", "poll").at[2] + 0.02,
        "longer neck moves poll forward",
      );
    } finally {
      fixture.close();
    }
  });
});
