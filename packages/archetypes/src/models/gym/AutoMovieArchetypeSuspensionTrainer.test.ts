import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeSuspensionTrainer } from "./AutoMovieArchetypeSuspensionTrainer";

const trainer = GYM_INPUTS.suspensionTrainer;
const trainerPart = {
  height: trainer.height,
  anchor: trainer.anchor,
  length: trainer.length,
  spread: trainer.spread,
  webbing: trainer.webbing,
  yoke: trainer.yoke,
  handleLength: trainer.handleLength,
  handleDiameter: trainer.handleDiameter,
  cradle: trainer.cradle,
  massKg: trainer.mass,
} as const satisfies AutoMovieArchetypeSuspensionTrainer.IPartParams;
const loop = trainer.height - trainer.anchor;

describe("AutoMovieArchetypeSuspensionTrainer", (): void => {
  test("hangs handles and foot loops at buckled lengths, swings at constant reach and takes up slack", (): void => {
    const parts = {
      full: AutoMovieArchetypeSuspensionTrainer.part(trainerPart),
      short: AutoMovieArchetypeSuspensionTrainer.part({ ...trainerPart, length: 0.6 }),
      thick: AutoMovieArchetypeSuspensionTrainer.part({ ...trainerPart, thickness: 0.004 }),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, length] of [
        ["full", trainer.length],
        ["short", 0.6],
      ] as const) {
        assertNear(fixture.port(key, "hang").at[1], trainer.height, `${key} hung from height`);
        for (const [grip, foot, side] of [
          ["leftGrip", "leftCradle", 1],
          ["rightGrip", "rightCradle", -1],
        ] as const) {
          assertNear(fixture.port(key, grip).at[0], (side * trainer.spread) / 2, `${key} ${grip} x`);
          assertNear(fixture.port(key, grip).at[1], loop - length, `${key} ${grip} y`);
          assertNear(
            fixture.port(key, foot).at[1],
            loop - length - trainer.cradle + trainer.webbing / 2,
            `${key} ${foot} y`,
          );
        }
        assertNear(fixture.weigh(key).mass, trainer.mass, `${key} mass`);
      }

      assertNear(fixture.weigh("thick").mass, trainer.mass, "thicker straps retain the total mass");
      assert.notEqual(fixture.weigh("thick").centre[1], fixture.weigh("full").centre[1]);
      const far = Math.hypot(trainer.spread / 2, trainer.length);
      const rightRest = fixture.port("full", "rightGrip").at;
      for (const [swing, aim, twist] of [
        [0, 60, 0],
        [0, -40, 0],
        [45, 30, 20],
      ] as const) {
        const state = { leftSwing: swing, leftAim: aim, leftTwist: twist };
        const [x, y, z] = fixture.port("full", "leftGrip", state).at;
        assertNear(Math.hypot(x, y - loop, z), far, `${swing} ${aim} ${twist}`);
        assertTriple(fixture.port("full", "rightGrip", state).at, rightRest, "right grip stays");
      }
      assert.ok(fixture.port("full", "leftGrip", { leftAim: 60 }).at[2] < 0, "lifted toward -Z");

      const near = { leftSlack: 0.4 };
      assertNear(
        fixture.port("full", "leftGrip", near).at[1] - fixture.port("full", "leftGrip").at[1],
        0.4,
        "raised",
      );
      assertNear(
        fixture.port("full", "leftCradle", near).at[1] - fixture.port("full", "leftCradle").at[1],
        0.4,
        "foot loop comes along",
      );
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ full: parts.full, short: parts.short });
  });
});
