import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSquashCourt } from "./AutoMovieArchetypeSquashCourt";

test("declares a squash court with its walls, tin and centred sites", () => {
  readPart(AutoMovieArchetypeSquashCourt.part(), (squash) => {
    assert.ok(Math.abs(squash.weigh().mass - 20000) <= 1e-6);
    assert.deepEqual(squash.sites(), ["back", "face", "t", "tin"]);
    assert.ok(Math.abs(squash.port("tin").at[1] - 0.48) <= 1e-9);
    assert.ok(Math.abs(squash.port("face").at[2] - 4.875) <= 1e-9);
    assert.ok(Math.abs(squash.port("back").at[2] + 4.875) <= 1e-9);
    assert.ok(Math.abs(squash.port("t").at[2] + 0.565) <= 1e-9);
  });
});

test("sizes the walls, tin and sites from stated dimensions and colors", () => {
  const colors = { tin: "#123456", walls: "#abcdef" } as const;
  const part = AutoMovieArchetypeSquashCourt.part({
    length: 10, width: 6, front: 4.5, back: 2, tin: 0.5, tinDepth: 0.04,
    short: 5, thickness: 0.12, massKg: 18000, colors,
  });
  readPart(part, (squash) => {
    assert.ok(Math.abs(squash.weigh().mass - 18000) <= 1e-6);
    assert.ok(Math.abs(squash.port("tin").at[1] - 0.5) <= 1e-9);
    assert.ok(Math.abs(squash.port("face").at[2] - 5) <= 1e-9);
    assert.ok(Math.abs(squash.port("t").at[2] + 0) <= 1e-9);
  });
  const fixture = openPartFixture({ squash: part });
  try {
    const scene = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "squash" }, { type: "scene" },
    ));
    const hexes = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
    assert.ok(hexes.has(colors.tin) && hexes.has(colors.walls));
  } finally {
    fixture.close();
  }
});

test("keeps physical dimensions, sites and ports in high detail while changing the drawing", () => {
  const part = AutoMovieArchetypeSquashCourt.part();
  assertPartDetail(part, { ports: ["face", "tin"], label: "squash-court" });
});
