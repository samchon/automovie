import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeStillRings } from "./AutoMovieArchetypeStillRings";

const gym = GYM_INPUTS.rings;
const gymMasses = {
  massKg: gym.mass,
  ringKg: gym.ringMass,
  strapKg: gym.strapMass,
  cableKg: gym.cableMass,
} as const satisfies AutoMovieArchetypeStillRings.IPartParams;
/** An author's own low frame for a training hall. */
const low = {
  ...gymMasses,
  innerHeight: 2.2,
  suspension: 2.6,
  spacing: 0.6,
  diameter: 0.03,
  opening: 0.2,
  strapLength: 0.5,
  strapWidth: 0.04,
  strapThickness: 0.004,
  cable: 0.01,
  beamLength: 2.8,
  beamHeight: 0.14,
  beamDepth: 0.1,
  post: 0.12,
  footWidth: 0.2,
  footHeight: 0.1,
  footDepth: 2,
  brace: 0.05,
  braceReach: 0.9,
  braceHeight: 1.8,
  swing: 60,
  sway: 25,
} as const satisfies AutoMovieArchetypeStillRings.IPartParams;

describe("AutoMovieArchetypeStillRings", (): void => {
  test("builds regulation and authored frames, swings and twists one ring at a time, and honours limits", (): void => {
    const parts = {
      regulation: AutoMovieArchetypeStillRings.part(gymMasses),
      low: AutoMovieArchetypeStillRings.part(low),
    };
    const fixture = openPartFixture(parts);
    try {
      const lowExtent = fixture.extent("low");
      assertNear(lowExtent.min.y, 0, "floor");
      assertNear(lowExtent.max.y, 4.8 + 0.14, "beam top");
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        assertNear(fixture.port("low", `${side}Grip`).at[0], sign * 0.3, `${side} ring`);
        assertNear(fixture.port("low", `${side}Grip`).at[1], 2.2 - 0.015, `${side} grip`);
      }
      assertNear(fixture.weigh("low").mass, gym.mass, "mass");

      for (const [key, pivotY] of [
        ["regulation", 2.9 + 3.0],
        ["low", low.innerHeight + low.suspension],
      ] as const) {
        const rest = fixture.port(key, "leftGrip").at;
        const other = fixture.port(key, "rightGrip").at;
        const hang = pivotY - rest[1];
        const aside = fixture.port(key, "leftGrip", { leftSway: 20 }).at;
        assertNear(aside[0], rest[0] + hang * Math.sin(Math.PI / 9), `${key} sway x`);
        assertNear(aside[1], pivotY - hang * Math.cos(Math.PI / 9), `${key} sway y`);
        const turned = fixture.port(key, "leftGrip", { leftTwist: 90 }).at;
        assertTriple(turned, rest, `${key} grip stays under twist`);
        assertTriple(fixture.port(key, "rightGrip", { leftSway: 20, leftTwist: 90 }).at, other, `${key} other ring stays`);
      }

      for (const side of ["left", "right"])
        for (const [id, limit] of [["Pivot", 60], ["Sway", 25]] as const) {
          const joint = `${side}${id}`;
          fixture.port("low", "leftGrip", { [joint]: limit });
          assert.throws(() => fixture.port("low", "leftGrip", { [joint]: limit + 1 }), joint);
        }
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
