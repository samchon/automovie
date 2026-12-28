import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeWoodenDummy } from "./AutoMovieArchetypeWoodenDummy";

const gym = GYM_INPUTS.woodenDummy;
const { mass: gymMass, ...gymRest } = gym;
const gymPart = {
  ...gymRest,
  massKg: gymMass,
} as const satisfies AutoMovieArchetypeWoodenDummy.IPartParams;
/** An author's own slim dummy for a child, bare and with fast arms. */
const slim = {
  height: 1.1,
  diameter: 0.16,
  shoulder: 0.95,
  arm: 0.24,
  leg: 0.5,
  massKg: 14,
  upperDrop: 0.2,
  lowerDrop: 0.25,
  armRadius: 0.018,
  legRadius: 0.028,
  root: 0.045,
  tip: 0.09,
  kneeReach: 0.2,
  below: 0.1,
} as const satisfies AutoMovieArchetypeWoodenDummy.IPartParams;

describe("AutoMovieArchetypeWoodenDummy", (): void => {
  test("places trunk, limbs and optional mount, and moves each arm independently within its play", (): void => {
    const parts = {
      gym: AutoMovieArchetypeWoodenDummy.part(gymPart),
      slim: AutoMovieArchetypeWoodenDummy.part(slim),
      giving: AutoMovieArchetypeWoodenDummy.part({
        ...gymPart,
        mount: { ...gym.mount, give: 0.04 },
      }),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, params] of [
        ["gym", gymPart],
        ["slim", slim],
      ] as const) {
        const knee = params.shoulder - params.upperDrop - params.lowerDrop;
        assertNear(fixture.extent(key).min.y, 0, `${key} floor`);
        assertNear(fixture.port(key, "leftArm").at[2], params.diameter / 2 + params.arm, `${key} arm reach`);
        assertNear(fixture.port(key, "leftArm").at[0], params.tip, `${key} left arm`);
        assertNear(fixture.port(key, "rightArm").at[0], -params.tip, `${key} right arm`);
        assertNear(
          fixture.port(key, "armMiddle").at[1],
          params.shoulder - params.upperDrop + params.armRadius,
          `${key} middle arm`,
        );
        assertNear(fixture.port(key, "trunk").at[2], params.diameter / 2, `${key} trunk face`);
        assertNear(fixture.port(key, "leg").at[1], knee + params.legRadius, `${key} leg knee height`);
        assertNear(fixture.port(key, "leg").at[2], params.diameter / 2 + params.kneeReach, `${key} leg knee reach`);
        assertNear(fixture.weigh(key).mass, params.massKg, `${key} mass`);
      }

      assert.deepEqual(
        [...fixture.sites("slim")].sort(),
        ["armMiddle", "leftArm", "leg", "rightArm", "trunk"],
      );

      const arms = [
        ["leftArm", "armLeft"],
        ["rightArm", "armRight"],
        ["armMiddle", "armMiddle"],
      ] as const;
      for (const [arm, joint] of arms) {
        const rest = fixture.port("gym", arm).at;
        assert.ok(fixture.port("gym", arm, { [`${joint}Lift`]: gym.play }).at[1] > rest[1], `${arm} up`);
        assert.ok(fixture.port("gym", arm, { [`${joint}Lift`]: -gym.play }).at[1] < rest[1], `${arm} down`);
        assert.ok(fixture.port("gym", arm, { [`${joint}Sway`]: gym.play }).at[0] > rest[0], `${arm} toward +X`);
        for (const [other] of arms.filter(([id]) => id !== arm))
          assertTriple(
            fixture.port("gym", other, { [`${joint}Lift`]: gym.play }).at,
            fixture.port("gym", other).at,
            `${other} stays`,
          );
      }

      assertNear(
        fixture.port("giving", "trunk").at[2] - fixture.port("giving", "trunk", { trunkGive: 0.04 }).at[2],
        0.04,
        "trunk gives backward on slats",
      );
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ gym: parts.gym, slim: parts.slim });
  });
});
