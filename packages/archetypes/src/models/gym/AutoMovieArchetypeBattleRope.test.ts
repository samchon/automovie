import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBattleRope } from "./AutoMovieArchetypeBattleRope";

const { mass: ropeMass, ...ropeRest } = GYM_INPUTS.battleRope;
const rope = { ...ropeRest, massKg: ropeMass } as const;

describe("AutoMovieArchetypeBattleRope", (): void => {
  test("reaches the taut length along the slide at a fixed spread and fall", () => {
    // 300 mm across, 400 mm down and 1.2 m along the slide use all 1.3 m of cord.
    const sizes = {
      ...ropeRest, length: 3, hand: 0.2, post: 0.1, spread: 0.7,
      height: 0.425, handleDiameter: 0.05, slack: 0.3,
    };
    const part = AutoMovieArchetypeBattleRope.part({ ...sizes, massKg: ropeMass });
    readPart(part, (thing) => {
      thing.shifts("leftGrip", { leftDraw: -0.2 }, [0, 0, -0.2]);
      thing.shifts("rightGrip", { rightDraw: 0.8 }, [0, 0, 0.8]);
      thing.refuses({ leftDraw: -0.201 }, { rightDraw: 0.801 });
    });
    const fixture = openPartFixture({});
    try {
      const model = AutoMovieArchetypeBattleRope.create({ ...sizes, mass: ropeMass });
      const joints = requireArchetypeFixture(fixture.compiler.model.product(model, { type: "joints" }));
      for (const name of ["leftDraw", "rightDraw"]) {
        const range = joints.find(({ id }) => id === name)?.axes[0]?.range;
        assert.ok(range);
        assertNear(range[0], -0.2, name + " taut");
        assertNear(range[1], 0.8, name + " gathered");
      }
    } finally {
      fixture.close();
    }
  });

  test("lays two handles on the floor and moves each hand independently", (): void => {
    const part = AutoMovieArchetypeBattleRope.part(rope);
    const fixture = openPartFixture({ rope: part });
    try {
      assertNear(fixture.extent("rope").min.y, 0, "on the floor");
      assertNear(fixture.weigh("rope").mass, rope.massKg, "mass");
      const left = fixture.port("rope", "leftGrip").at;
      const right = fixture.port("rope", "rightGrip").at;
      assertNear(left[0], rope.spread / 2, "left grip x");
      assertNear(right[0], -rope.spread / 2, "right grip x");
      // Most of the rope lies along the two runs between the post and the handles.
      const fraction = fixture.weigh("rope").centre[2] / left[2];
      assert.ok(fraction > 0.45 && fraction < 0.55, "the rope weighs along its runs");

      const lifted = fixture.port("rope", "leftGrip", { leftAim: 8, leftDraw: 0.3 }).at;
      assert.ok(lifted[1] > left[1] + 0.5, "lifted");
      assert.deepEqual(
        fixture.port("rope", "rightGrip", { leftAim: 8, leftDraw: 0.3 }).at,
        right,
        "right hand unchanged",
      );
      assert.ok(fixture.port("rope", "leftGrip", { leftSwing: -5 }).at[0] > left[0] + 0.3, "outward");
      assert.ok(fixture.port("rope", "leftGrip", { leftSwing: 5 }).at[0] < left[0] - 0.3, "inward");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ rope: part });
  });
});
