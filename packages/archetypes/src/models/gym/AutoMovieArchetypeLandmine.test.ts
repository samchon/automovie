import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeBarbell } from "./AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeLandmine } from "./AutoMovieArchetypeLandmine";

const { mass: lmMass, ...lmRest } = GYM_INPUTS.landmine;
const landmine = { ...lmRest, massKg: lmMass } as const;

describe("AutoMovieArchetypeLandmine", (): void => {
  test("stands on its plate, pivots its sleeve in lift and swing, and admits a barbell end", (): void => {
    const lm = AutoMovieArchetypeLandmine.part(landmine);
    const bar = AutoMovieArchetypeBarbell.part({ kind: "mens" });
    const fixture = openPartFixture({ lm, bar });
    try {
      assertNear(fixture.extent("lm").min.y, 0, "floor");
      assertNear(fixture.port("lm", "sleeve").at[1], landmine.pivot, "pivot height");
      assertNear(fixture.weigh("lm").mass, landmine.massKg, "mass");
      for (const [lift, swing] of [[60, 0], [30, 45], [0, -60]] as const) {
        const at = fixture.port("lm", "sleeve", { lift, swing }).at;
        assertNear(Math.hypot(at[0], at[1] - landmine.pivot, at[2]), landmine.arm, `${lift} ${swing}`);
      }
      assert.ok(fixture.port("lm", "sleeve", { swing: 45 }).at[0] < 0, "toward -X");
      assertNear(fixture.port("bar", "leftEnd").at[0], 1.1, "bar left end");
      assertNear(fixture.port("bar", "rightEnd").at[0], -1.1, "bar right end");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ lm });
  });
});
