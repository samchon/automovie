import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStageAtlatl } from "./AutoMovieArchetypeStageAtlatl";

describe("AutoMovieArchetypeStageAtlatl", (): void => {
  test("builds each drawn atlatl at its stated length and weight under its scene id", (): void => {
    const { kind: _kind, ...inputs } = LONG_TOOL_INPUTS.atlatl;
    for (const seed of [0, 1, 2]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeStageAtlatl.create(
            { ...inputs, id: "camp/atlatl" },
            seed,
          ),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const { length, mass } = publication.model.dimensions;
      assert.ok(length !== undefined && mass !== undefined, `${seed}`);
      assert.ok(
        Math.abs(archetypeExtent(reader, "y").size - length) <= 1e-12,
        `${seed} length`,
      );
      assert.ok(
        Math.abs(publication.model.properties!.mass - mass) <= 1e-12,
        `${seed} mass`,
      );
      assert.equal(publication.model.id, "camp/atlatl");
    }
  });

  test("points a drawn spur back at the handle, its setback from the far end and its rise over the face", (): void => {
    const { kind: _kind, ...inputs } = LONG_TOOL_INPUTS.atlatl;
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeStageAtlatl.create({ ...inputs, spurRise: 0.008 }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const { length, thickness, spurSetback, spurLength } = publication.model.dimensions;
    assert.ok(
      length !== undefined &&
        thickness !== undefined &&
        spurSetback !== undefined &&
        spurLength !== undefined,
    );
    const spur = publication.model.affordances.find(({ id }) => id === "spur");
    assert.ok(spur !== undefined);
    const run = archetypeExtent(reader, "y", ["spur"]);
    const rise = archetypeExtent(reader, "z", ["spur"]);
    assert.ok(Math.abs(run.low - (length - spurSetback)) <= 1e-12, "the point");
    assert.ok(Math.abs(run.size - spurLength) <= 1e-12, "the root beyond it");
    assert.ok(Math.abs(rise.low - thickness / 2) <= 1e-12, "on the face");
    assert.ok(Math.abs(rise.size - 0.008) <= 1e-12, "risen as stated");
    assert.ok(Math.abs(spur.frame.translation.y - run.low) <= 1e-12);
    assert.ok(Math.abs(spur.frame.translation.z - rise.high) <= 1e-12);
  });

  test("shapes the spur undercut point from build", (): void => {
    const { kind: _kind, ...inputs } = LONG_TOOL_INPUTS.atlatl;
    const declaration = AutoMovieArchetypeStageAtlatl.create({
      ...inputs,
      build: { point: 0.5 },
    });
    requireArchetypeFixture(compiler.model.compile(declaration));
    const spur = declaration.parts.find(({ id }) => id === "spur");
    assert.ok(spur && spur.shape.type === "extrusion");
    const first = spur.shape.outer[0];
    assert.ok(first && "y" in first);
    assert.deepEqual(first.y, {
      operator: "*",
      left: 0.5,
      right: { dimension: "spurLength" },
    });
  });
});
