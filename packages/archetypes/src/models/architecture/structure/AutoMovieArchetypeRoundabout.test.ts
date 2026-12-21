import { AutoMovieCompiler } from "@automovie/compiler";
import { PLAYGROUND_INPUTS } from "../../../executable/cases/internal/PLAYGROUND_INPUTS";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeRoundabout } from "./AutoMovieArchetypeRoundabout";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

describe("AutoMovieArchetypeRoundabout.disc", (): void => {
  for (const radius of [0.8, 1.5]) {
    const inputs = { ...PLAYGROUND_INPUTS.roundabout, radius };
    const base = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeRoundabout.create({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeRoundabout.test.ts", line: 15, column: 7 },  ...inputs }),
    ));
    const disc = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeRoundabout.disc({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeRoundabout.test.ts", line: 18, column: 7 },  ...inputs }),
    ));
    const reader = requireArchetypeFixture(compiler.model.prepare(disc, { tables: ["extent"], sites: [] }));
    const { height } = base.model.dimensions;
    assert.equal(base.model.dimensions.radius, radius);
    assert.ok(Math.abs(disc.model.properties!.mass - inputs.discMass) <= 1e-12);
    test(`spins the roundabout's own platform, its top at the roundabout's height (radius ${radius})`, (): void => {
      assert.ok(radius !== undefined && height !== undefined);
      assert.ok(Math.abs(archetypeExtent(reader, "y", ["platform"]).high - height) <= 1e-12);
      assert.ok(Math.abs(archetypeExtent(reader, "x", ["platform"]).size - 2 * radius) <= 1e-9);
      assert.ok(Math.abs(disc.model.affordances.find(({ id }) => id === "platform")!.frame.translation.y - height) <= 1e-12);
    });

    test(`stands its four grab bars a quarter turn apart inside the rim, the first toward +Z (radius ${radius})`, (): void => {
      assert.ok(radius !== undefined);
      const bars = [0, 1, 2, 3].map((k) => disc.model.affordances.find(({ id }) => id === `bar${k}`)!.frame.translation);
      for (const [k, at] of bars.entries()) {
        const turn: number = (k * Math.PI) / 2;
        const out: number = Math.hypot(at.x, at.z);
        assert.ok(out < radius, `bar${k} inside the rim`);
        assert.ok(Math.abs(at.x - out * Math.sin(turn)) <= 1e-9 && Math.abs(at.z - out * Math.cos(turn)) <= 1e-9, `bar${k} heading`);
      }
    });

    test(`keeps the shared model laws (radius ${radius})`, (): void => {
      assert.deepEqual(inspectArchetypeModel(compiler, disc), []);
    });
  }
});
