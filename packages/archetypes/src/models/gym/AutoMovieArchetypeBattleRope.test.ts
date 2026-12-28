import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeBattleRope } from "./AutoMovieArchetypeBattleRope";

const { mass: ropeMass, ...ropeRest } = GYM_INPUTS.battleRope;
const rope = { ...ropeRest, massKg: ropeMass } as const;

describe("AutoMovieArchetypeBattleRope", (): void => {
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
