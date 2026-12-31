import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHandgun } from "../weapons/AutoMovieArchetypeHandgun";
import { AutoMovieArchetypeBattleRope } from "./AutoMovieArchetypeBattleRope";
import { AutoMovieArchetypeCableMachine } from "./AutoMovieArchetypeCableMachine";
import { AutoMovieArchetypeResistanceBand } from "./AutoMovieArchetypeResistanceBand";
import { AutoMovieArchetypeRowingMachine } from "./AutoMovieArchetypeRowingMachine";
import { AutoMovieArchetypeSuspensionTrainer } from "./AutoMovieArchetypeSuspensionTrainer";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeJumpRope } from "./AutoMovieArchetypeJumpRope";

const INCH = AutoMovieArchetypeUnits.INCH;
const HANDGUN_ACTIONS_SIZES = {
  hammerTravel: { half: (0.25 + 0.75) * INCH, full: 1.75 * INCH },
  spur: 0.045,
} as const;
const beaded = {
  cable: "specimen",
  handle: "specimen",
  stock: 2.1,
  handleLength: 0.12,
  gripDiameter: 0.028,
  cord: 0.009,
  massKg: 0.2,
} as const;

describe("AutoMovieArchetypeJumpRope", (): void => {
  test("lies straight on the floor or opens into a swinging loop about its handles", (): void => {
    const swing = { separation: 0.4, reach: 0.7 };
    const parts = {
      named: AutoMovieArchetypeJumpRope.part({ cable: "10ft", handle: "SR-1", massKg: 0.15 }),
      beaded: AutoMovieArchetypeJumpRope.part(beaded),
      looped: AutoMovieArchetypeJumpRope.part({ ...beaded, swing }),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, stock, handleLength, mass] of [
        ["named", 120 * INCH, 6.75 * INCH, 0.15],
        ["beaded", beaded.stock, beaded.handleLength, beaded.massKg],
      ] as const) {
        const ext = fixture.extent(key);
        assertNear(ext.max.x - ext.min.x, stock + 2 * handleLength, `${key} end to end`);
        assertNear(ext.min.y, 0, `${key} floor`);
        assertNear(fixture.port(key, "leftGrip").at[0], (stock + handleLength) / 2, `${key} left`);
        assertNear(fixture.port(key, "rightGrip").at[0], -(stock + handleLength) / 2, `${key} right`);
        assertNear(fixture.weigh(key).mass, mass, `${key} mass`);
        assert.ok(!fixture.sites(key).includes("cordTop"), `${key} straight has no cordTop`);
      }

      assertNear(fixture.port("looped", "cordTop").at[1], swing.reach + beaded.cord / 2, "loop top");
      assertNear(
        fixture.port("looped", "cordTop", { ropeTurn: 90 }).at[2],
        swing.reach + beaded.cord / 2,
        "quarter turn forward",
      );
      assertNear(
        fixture.port("looped", "leftGrip").at[0],
        (swing.separation + beaded.handleLength) / 2,
        "handle outward",
      );
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});

test("Preserve multiple complete turns across sporting joints and swivels", () => {
  const fixture = openPartFixture({
    rope: AutoMovieArchetypeJumpRope.part({ ...beaded, swing: { separation: 0.4, reach: 0.7 } }),
    rower: AutoMovieArchetypeRowingMachine.part({ ...GYM_INPUTS.rower, legs: "standard" }),
    cable: AutoMovieArchetypeCableMachine.part(),
    suspension: AutoMovieArchetypeSuspensionTrainer.part(),
    battle: AutoMovieArchetypeBattleRope.part(),
    band: AutoMovieArchetypeResistanceBand.part({ kind: "tube" }),
    stage: AutoMovieArchetypeHandgun.part({ frame: "revolver" }),
  });
  try {
    for (const [id, control] of Object.entries({
      rope: "ropeTurn", rower: "fan", cable: "twist", suspension: "leftTwist",
      battle: "leftTwist", band: "leftTwist",
    })) {
      const reader = requireArchetypeFixture(
        fixture.compiler.parts.prepare(id, { controls: [control], ports: [] }),
      );
      try {
        for (const angle of [179, 181, 360, 720, -720]) {
          const pose = requireArchetypeFixture(reader.pose({ [control]: angle }));
          assert.equal(pose.values[control], angle, id);
        }
      } finally {
        reader.close();
      }
    }
    const reader = requireArchetypeFixture(
      fixture.compiler.parts.prepare("stage", { controls: ["hammer", "cylinder"], ports: [] }),
    );
    try {
      const { hammerTravel, spur } = HANDGUN_ACTIONS_SIZES;
      const full = (hammerTravel.full / spur) * (180 / Math.PI);
      let from = { hammer: 0, cylinder: 0 };
      for (let step = 1; step <= 7; step++) {
        const cocked = requireArchetypeFixture(reader.pose({ hammer: full }, from));
        assertNear(cocked.values["cylinder"]!, step * 60, "stage cylinder");
        from = { hammer: 0, cylinder: cocked.values["cylinder"]! };
      }
    } finally {
      reader.close();
    }
  } finally {
    fixture.close();
  }
});
