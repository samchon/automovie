import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeRhythmicBall } from "./AutoMovieArchetypeRhythmicBall";

test("keeps the palm under the drawn ball as its diameter and mass change", () => {
  for (const [diameter, mass] of [[0.18, 0.4], [0.2, 0.45]] as const) {
    const part = AutoMovieArchetypeRhythmicBall.part({ diameter, massKg: mass });
    const fixture = openPartFixture({ ball: part });
    try {
      assertNear(fixture.port("ball", "push").at[1], 0, "palm");
      assertNear(fixture.port("ball", "grip").at[1], diameter / 2, "grip centre");
      const places = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "ball" },
          { type: "affordances" },
        ),
      )!;
      const grip = places.find(({ id }) => id === "grip");
      const surface = grip && "surface" in grip ? grip.surface : undefined;
      if (surface?.type !== "line") assert.fail("grip place has a line surface");
      assertNear(surface.points[1]!.x - surface.points[0]!.x, diameter, "grip aperture");
      const extent = fixture.extent("ball");
      assertNear(extent.max.z - extent.min.z, diameter, "ball depth");
      assertNear(fixture.weigh("ball").mass, mass, "rubber shell");
    } finally {
      fixture.close();
    }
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

    const rebounded = AutoMovieArchetypeRhythmicBall.part({
      diameter: 0.19,
      massKg: 0.41,
      rebound: { drop: 1.5, rise: 0.9 },
    });
    const reboundFixture = openPartFixture({ rebounded });
    try {
      const r = requireArchetypeFixture(
        reboundFixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "rebounded" },
          { type: "restitution" },
        ),
      );
      assert.equal(typeof r, "number");
      assertNear(r as number, Math.sqrt(0.9 / 1.5), "rebound restitution");
    } finally {
      reboundFixture.close();
    }

    const squeezed = AutoMovieArchetypeRhythmicBall.part({
      diameter: 0.19,
      massKg: 0.41,
      squeeze: {
        type: "squeeze",
        area: 0.01,
        readings: [{ load: 120, depth: 0.02 }],
        greatest: 0.05,
        source: "rhythmic ball compression",
      },
    });
    const ballUse = squeezed.uses["ball/ball"];
    assert.ok(ballUse !== undefined && "type" in ballUse.part && ballUse.part.type === "leaf");
    assert.equal(ballUse.part.yields?.type, "squeeze");
    assert.equal(ballUse.part.drawing, undefined);
  });
});
