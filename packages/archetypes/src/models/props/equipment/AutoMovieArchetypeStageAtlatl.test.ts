import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LONG_TOOL_INPUTS } from "../../../executable/cases/internal/LONG_TOOL_INPUTS";
import { ATLATL_SPUR } from "../../../internal/hand-tool-geometry/ATLATL_SPUR";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStageAtlatl } from "./AutoMovieArchetypeStageAtlatl";

const { kind: _kind, mass: ATLATL_MASS, ...ATLATL_DIMS } = LONG_TOOL_INPUTS.atlatl;

describe("AutoMovieArchetypeStageAtlatl", (): void => {
  test("builds each drawn atlatl at its stated length and weight", (): void => {
    const lengths = [0.54, 0.56, 0.58] as const;
    const fixture = openPartFixture(
      Object.fromEntries(
        lengths.map((length, i) => [
          `a${i}`,
          AutoMovieArchetypeStageAtlatl.part({ ...ATLATL_DIMS, length, kg: ATLATL_MASS }),
        ]),
      ),
    );
    try {
      lengths.forEach((length, i) => {
        const id = `a${i}`;
        const extent = fixture.extent(id);
        assert.ok(Math.abs(extent.max.y - extent.min.y - length) <= 1e-12, `${i} length`);
        assert.ok(Math.abs(fixture.weigh(id).mass - ATLATL_MASS) <= 1e-12, `${i} mass`);
      });
    } finally {
      fixture.close();
    }
  });

  test("points a drawn spur back at the handle, its setback from the far end and its rise over the face", (): void => {
    const fixture = openPartFixture({
      atlatl: AutoMovieArchetypeStageAtlatl.part({
        ...ATLATL_DIMS,
        kg: ATLATL_MASS,
        spurRise: 0.008,
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "atlatl" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const spurParts = scene.parts
        .map(({ id }) => id)
        .filter((id) => id === "spur" || id.startsWith("spur:"));
      const length: number = 0.6604;
      const spurSetback: number = 0.0762;
      const spurLength: number = ATLATL_SPUR.spurLength;
      const thickness: number = ATLATL_DIMS.thickness;
      const spur = affordances.find(({ id }) => id === "spur");
      assert.ok(spur !== undefined);
      const run = archetypeExtent(reader, "y", spurParts);
      const rise = archetypeExtent(reader, "z", spurParts);
      assert.ok(Math.abs(run.low - (length - spurSetback)) <= 1e-12, "the point");
      assert.ok(Math.abs(run.size - spurLength) <= 1e-12, "the root beyond it");
      assert.ok(Math.abs(rise.low - thickness / 2) <= 1e-12, "on the face");
      assert.ok(Math.abs(rise.size - 0.008) <= 1e-12, "risen as stated");
      assert.ok(Math.abs(spur.frame.translation.y - run.low) <= 1e-12);
      assert.ok(Math.abs(spur.frame.translation.z - rise.high) <= 1e-12);
    } finally {
      fixture.close();
    }
  });

  test("shapes the spur undercut point from build", (): void => {
    const part = AutoMovieArchetypeStageAtlatl.part({
      ...ATLATL_DIMS,
      kg: ATLATL_MASS,
      build: { point: 0.5 },
    });
    const fixture = openPartFixture({ atlatl: part });
    try {
      const spurUse = part.uses["spur"]?.part;
      assert.ok(spurUse && "element" in spurUse);
      const shape = spurUse.element.shape;
      assert.ok(typeof shape === "object" && "type" in shape && shape.type === "extrusion");
      const first = shape.outer[0];
      assert.ok(first && "y" in first);
      assert.deepEqual(first.y, { operator: "*", left: 0.5, right: ATLATL_SPUR.spurLength });
      const source = { type: "reference", target: "part-model", id: "atlatl" } as const;
      const scene = requireArchetypeFixture(fixture.compiler.model.product(source, { type: "scene" }));
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(source, { tables: ["mesh"], sites: [] }),
      );
      const shoulder = 0.6604 - 0.0762 + 0.5 * ATLATL_SPUR.spurLength;
      assert.ok(scene.parts.some(({ id }) => {
        if (!id.startsWith("spur:")) return false;
        const { positions } = requireArchetypeFixture(
          reader.read({ type: "mesh", part: id, state: {} }),
        ).mesh;
        return positions.some((value, index) =>
          index % 3 === 1 && Math.abs(value - shoulder) <= 1e-12);
      }), "the undercut reaches the stated station");
      assert.ok(fixture.weigh("atlatl").mass > 0);
    } finally {
      fixture.close();
    }
  });
});
