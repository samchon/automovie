import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeExerciseBall } from "./AutoMovieArchetypeExerciseBall";

const { stability, medicine } = GYM_INPUTS.exerciseBall;

describe("AutoMovieArchetypeExerciseBall", (): void => {
  test("rests stability and medicine balls on the floor with grips, crown and shell/solid inertia", (): void => {
    const parts = {
      air: AutoMovieArchetypeExerciseBall.part({ diameter: stability.diameter, massKg: stability.mass, fill: "air" }),
      solid: AutoMovieArchetypeExerciseBall.part({ diameter: stability.diameter, massKg: stability.mass, fill: "solid" }),
      medicine: AutoMovieArchetypeExerciseBall.part({ diameter: medicine.diameter, massKg: medicine.mass, fill: "solid" }),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, params] of [["air", stability], ["medicine", medicine]] as const) {
        const ext = fixture.extent(key);
        assertNear(ext.min.y, 0, `${key} floor`);
        assertNear(ext.max.x - ext.min.x, params.diameter, `${key} x`);
        assertNear(ext.max.y - ext.min.y, params.diameter, `${key} y`);
        assertNear(ext.max.z - ext.min.z, params.diameter, `${key} z`);
        assertNear(fixture.weigh(key).mass, params.mass, `${key} mass`);
      }
      for (const id of ["grip", "leftGrip", "rightGrip"] as const) {
        assertNear(fixture.port("medicine", id).at[1], medicine.diameter / 2, id);
      }
      assertNear(fixture.port("medicine", "top").at[1], medicine.diameter, "crown");
      assertNear(fixture.port("medicine", "seat").at[1], medicine.diameter, "seat");

      for (const [key, share] of [["air", 2 / 3], ["solid", 2 / 5]] as const) {
        const props = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id: key },
            { type: "properties" },
          ),
        )!;
        const radius = stability.diameter / 2;
        const whole = share * stability.mass * radius * radius;
        for (const one of [props.inertia.xx, props.inertia.yy, props.inertia.zz]) {
          assert.ok(Math.abs(one / whole - 1) <= 0.02, `${key}: ${one} against ${whole}`);
        }
      }
    } finally {
      fixture.close();
    }

    const plain = AutoMovieArchetypeExerciseBall.part({ diameter: stability.diameter, massKg: stability.mass });
    assert.equal(plain.rig?.materials, undefined);
    const bouncy = AutoMovieArchetypeExerciseBall.part({
      diameter: stability.diameter,
      massKg: stability.mass,
      restitution: 0.7,
    });
    assert.equal(bouncy.rig?.materials?.[0]?.restitution, 0.7);
    const rebounded = AutoMovieArchetypeExerciseBall.part({
      diameter: medicine.diameter,
      massKg: medicine.mass,
      fill: "solid",
      material: "rubber",
      rebound: { drop: 1.8, rise: 1 },
    });
    const reboundFixture = openPartFixture({ rebounded });
    try {
      const solids = requireArchetypeFixture(
        reboundFixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "rebounded" },
          { type: "solids" },
        ),
      );
      const surfaces = [
        ...new Set(
          Object.values(solids).flatMap((shapes) => shapes.map(({ material }) => material)),
        ),
      ];
      assert.deepEqual(surfaces, ["rubber"]);
      const stated = requireArchetypeFixture(
        reboundFixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "rebounded" },
          { type: "statedRig" },
        ),
      );
      assert.equal(stated?.materials, undefined);
      const r = requireArchetypeFixture(
        reboundFixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "rebounded" },
          { type: "restitution" },
        ),
      );
      assert.equal(typeof r, "number");
      assertNear(r as number, Math.sqrt(1 / 1.8), "rebound restitution");
    } finally {
      reboundFixture.close();
    }
    const squeezed = AutoMovieArchetypeExerciseBall.part({
      diameter: stability.diameter,
      massKg: stability.mass,
      squeeze: {
        type: "squeeze",
        area: 0.05,
        readings: [{ load: 600, depth: 0.08 }],
        greatest: 0.2,
        source: "stability ball seated deflection",
      },
    });
    const ballUse = squeezed.uses["ball/ball"];
    assert.ok(ballUse !== undefined && "type" in ballUse.part && ballUse.part.type === "leaf");
    assert.equal(ballUse.part.yields?.type, "squeeze");
    assert.equal(ballUse.part.drawing, undefined);
    assertPartDualDetail(parts);
  });
});
