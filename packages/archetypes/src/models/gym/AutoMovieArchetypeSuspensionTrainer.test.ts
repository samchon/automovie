import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeSuspensionTrainer } from "./AutoMovieArchetypeSuspensionTrainer";

const location = { file: "src/models/gym/AutoMovieArchetypeSuspensionTrainer.test.ts", line: 11, column: 18 };
const trainer = GYM_INPUTS.suspensionTrainer;
const loop = trainer.height - trainer.anchor;

describe("AutoMovieArchetypeSuspensionTrainer", (): void => {
  test("hangs both handles and their foot loops at the length the buckles set", (): void => {
    for (const length of [trainer.length, 0.6]) {
      const { model, site } = prepareArchetype(AutoMovieArchetypeSuspensionTrainer.create({ location, ...trainer, length }));
      assertNear(site("hang").y, trainer.height, "hung from its height");
      for (const [grip, foot, side] of [["leftGrip", "leftCradle", 1], ["rightGrip", "rightCradle", -1]] as const) {
        assertNear(site(grip).x, side * trainer.spread / 2, grip);
        assertNear(site(grip).y, loop - length, grip);
        assertNear(site(foot).y, loop - length - trainer.cradle + trainer.webbing / 2, foot);
      }
      assertNear(model.properties!.mass, trainer.mass, "mass");
    }
  });

  test("keeps a handle at the strap's length in every direction and leaves the other alone", (): void => {
    const { site } = prepareArchetype(AutoMovieArchetypeSuspensionTrainer.create({ location, ...trainer }));
    const far = Math.hypot(trainer.spread / 2, trainer.length);
    for (const [swing, aim, twist] of [[0, 60, 0], [0, -40, 0], [45, 30, 20]] as const) {
      const state = { leftSwing: [swing], leftAim: [aim], leftTwist: [twist] };
      const { x, y, z } = site("leftGrip", state);
      assertNear(Math.hypot(x, y - loop, z), far, `${swing} ${aim} ${twist}`);
      assert.deepEqual(site("rightGrip", state), site("rightGrip"));
    }
    assert.ok(site("leftGrip", { leftAim: [60] }).z < 0, "lifted toward -Z");
  });

  test("lets a hand come nearer than the strap is long", (): void => {
    const { affordance, reader, site } = prepareArchetype(AutoMovieArchetypeSuspensionTrainer.create({ location, ...trainer }));
    const near = { leftSlack: [0.4] };
    assertNear(site("leftGrip", near).y - site("leftGrip").y, 0.4, "raised");
    assertNear(site("leftCradle", near).y - site("leftCradle").y, 0.4, "the foot loop comes along");
    assertNear(affordance("leftSlack").travel!, trainer.length - trainer.yoke - trainer.handleDiameter, "up to the loop");
    assert.ok(archetypeExtent(reader, "y", ["handle-left"], { leftSlack: [affordance("leftSlack").travel!] }).high < loop);
  });

  test("hangs flat webbing that turns with its handle", (): void => {
    for (const thickness of [undefined, 0.004]) {
      const { reader } = prepareArchetype(AutoMovieArchetypeSuspensionTrainer.create({ location, ...trainer, thickness }));
      // Lifted level toward -Z, and swung round to +X, where the strap runs along the first width.
      const lifted: IAutoMovieModelReader.IState[] = [{}, { leftAim: [80] }, { leftSwing: [-90], leftAim: [80] }];
      for (const state of lifted) {
        const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
        for (const id of ["strap-left", "yoke-left-min", "yoke-left-max", "foot-left-min", "foot-left-max"]) {
          const { geometry } = pose.parts.find((part) => part.id === id)!;
          assert.ok(geometry.type === "primitive" && geometry.shape.type === "box", id);
          assertNear(geometry.shape.width, trainer.webbing, `${id} width`);
          assertNear(geometry.shape.depth, thickness ?? 0.0025, `${id} thickness`);
        }
      }
    }
  });

  test("refuses handles that meet, a strap shorter than its yoke and loops on the floor", (): void => {
    for (const [change, reason] of [
      [{ spread: 0.1 }, /clear of each other/],
      [{ length: 0.15 }, /longer than its yoke/],
      [{ height: 1.5 }, /clear of the floor/],
      [{ thickness: 0.04 }, /no thicker than it is broad/],
      [{ cradle: 0.02 }, /A foot goes between/],
    ] as const)
      assertArchetypeRefused(AutoMovieArchetypeSuspensionTrainer.create({ location, ...trainer, ...change }), reason);
  });
});
