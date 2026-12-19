import assert from "node:assert/strict";
import { AutoMovieCoreModelCompiler } from "@automovie/core";
import { describe, test } from "vitest";

import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeHorse } from "./AutoMovieArchetypeHorse";
import { AutoMovieArchetypeEquine } from "./AutoMovieArchetypeEquine";

describe("AutoMovieArchetypeEquine", (): void => {
  test("anchors mass on the measured warmbloods and scales with the barrel law", (): void => {
    const mean = AutoMovieArchetypeEquine.JENSEN;
    const mass = AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeEquine.MASS, {
      withers: mean.withers,
      girth: mean.girth,
    });
    assert.ok(Math.abs(mass - mean.mass) <= 1e-9, `${mass}`);
    const doubled = AutoMovieCoreModelCompiler.derive(AutoMovieArchetypeEquine.MASS, {
      withers: mean.withers * 2,
      girth: mean.girth * 2,
    });
    assert.ok(Math.abs(doubled - mean.mass * 8) <= 1e-9, `${doubled}`);
  });

  test("builds an equid from a profile and refuses a dimension outside its bands", (): void => {
    const profile = AutoMovieArchetypeHorse.PROFILE;
    const model = requireArchetypeFixture(
      AutoMovieArchetypeEquine.equid(
        profile,
        { id: "equid" } as Parameters<typeof AutoMovieArchetypeEquine.equid>[1],
        1,
      ),
    );
    assert.equal(model.id, "equid");
    assert.equal(model.archetype, profile.archetype);
    assert.deepEqual(inspectArchetypeModel(model), []);
    const refused = AutoMovieArchetypeEquine.equid(
      profile,
      {
        id: "refused",
        withersHeight: 0.5,
      } as Parameters<typeof AutoMovieArchetypeEquine.equid>[1],
      1,
    );
    assert.ok(!refused.success);
    assert.ok(refused.errors.some(({ axis }) => axis === "withersHeight"));
  });
});
