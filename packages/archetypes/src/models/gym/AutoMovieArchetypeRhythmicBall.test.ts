import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { partMass } from "../../internal/test/archetypes/partMass";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeRhythmicBall } from "./AutoMovieArchetypeRhythmicBall";

test("keeps the palm under the drawn ball as its diameter and mass change", () => {
  for (const [diameter, mass] of [[0.18, 0.4], [0.2, 0.45]] as const) {
    const { affordance, site, publication, reader } = prepareArchetype(
      AutoMovieArchetypeRhythmicBall.create({ diameter, mass }, 1),
    );
    assertNear(site("push").y, 0, "palm");
    assertNear(site("grip").y, diameter / 2, "grip centre");
    assertNear(affordance("grip").aperture!, diameter, "grip aperture");
    assertNear(archetypeExtent(reader, "z").size, diameter, "ball depth");
    assertNear(partMass(publication, "ball"), mass, "rubber shell");
  }
});

describe("AutoMovieArchetypeRhythmicBall", (): void => {
  test("rests on the floor, carries its weight in its thin skin, and keeps authored restitution", (): void => {
    const parts = {
      small: AutoMovieArchetypeRhythmicBall.part({ diameter: 0.16, massKg: 0.3 }),
      norm: AutoMovieArchetypeRhythmicBall.part({ diameter: 0.19, massKg: 0.41, restitution: 0.8 }),
    };
    assert.equal(parts.norm.rig?.materials?.[0]?.restitution, 0.8);
    const fixture = openPartFixture(parts);
    try {
      for (const [key, diameter, mass] of [
        ["small", 0.16, 0.3],
        ["norm", 0.19, 0.41],
      ] as const) {
        const ext = fixture.extent(key);
        assertNear(ext.min.y, 0, `${key} floor`);
        assertNear(ext.max.x - ext.min.x, diameter, `${key} x`);
        assertNear(ext.max.y - ext.min.y, diameter, `${key} y`);
        assertNear(ext.max.z - ext.min.z, diameter, `${key} z`);
        assertNear(fixture.weigh(key).mass, mass, `${key} mass`);
        assertNear(fixture.port(key, "grip").at[1], diameter / 2, `${key} grip`);
        assertNear(fixture.port(key, "push").at[1], 0, `${key} push`);
      }
      const props = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "norm" },
          { type: "properties" },
        ),
      )!;
      const shell = (2 / 3) * 0.41 * (0.19 / 2) ** 2;
      for (const one of [props.inertia.xx, props.inertia.yy, props.inertia.zz]) {
        assert.ok(Math.abs(one / shell - 1) <= 0.02, `${one} vs ${shell}`);
      }
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
