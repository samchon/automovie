import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeViolin } from "./AutoMovieArchetypeViolin";

test("the shaped neck is as long as the plain one while the pegs turn", () => {
  const violin = AutoMovieArchetypeViolin.part({ size: "4/4" });
  assertPartDualDetail({ violin });
  assertPartDetail(violin, {
    ports: ["base"],
    state: { string1Peg: 90, string4Peg: -180 },
    label: "Violin",
  });
  const fixture = openPartFixture({ high: AutoMovieArchetypePart.use(violin, { detail: "high" }) });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "high" },
        { type: "scene" },
      ),
    );
    const neck = scene.parts.find(
      ({ id, name }) =>
        name === "neck" || id === "neck" || id === "neck:neck" || id.startsWith('["neck:neck",'),
    );
    assert.ok(neck !== undefined && neck.geometry.type === "mesh");
    const values = Array.from(neck.geometry.mesh.positions).filter((_, i) => i % 3 === 1);
    // The published neck of a full-size violin.
    assert.ok(Math.abs(Math.max(...values) - Math.min(...values) - 0.138) <= 1e-12);
  } finally {
    fixture.close();
  }
});
