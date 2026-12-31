import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeShuttlecock } from "./AutoMovieArchetypeShuttlecock";

test("sets sixteen quills and vanes on a cork standing on the origin", () => {
  const shuttle = AutoMovieArchetypeShuttlecock.part();
  const fixture = openPartFixture({ shuttle });
  try {
    const scene = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "shuttle" }, { type: "scene" },
    ));
    for (const prefix of ["quill", "vane"]) {
      assert.equal(scene.parts.filter(({ id }) => id.includes(prefix)).length, 16, prefix);
    }
    assert.ok(Math.abs(fixture.extent("shuttle").min.y) <= 1e-12);
  } finally {
    fixture.close();
  }
  assertPartDualDetail({ shuttle });
});

test("lays stated feather, cork and skirt dimensions and divides mass", () => {
  for (const params of [
    { massKg: 0.005 },
    {
      corkHeight: 0.022, quillCircle: 0.0205, seatDepth: 0.004,
      vaneLength: 0.045, massKg: 0.005, skirtMassKg: 0.0018,
    },
  ] as const) {
    const shuttle = AutoMovieArchetypeShuttlecock.part(params);
    const fixture = openPartFixture({ shuttle });
    try {
      assert.ok(Math.abs(fixture.weigh("shuttle").mass - 0.005) <= 1e-12);
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ shuttle });
  }
});

test("points grip and strike face down through the cork", () => {
  const corkDiameter = 0.0265;
  const shuttle = AutoMovieArchetypeShuttlecock.part({ corkDiameter, corkHeight: 0.022 });
  const fixture = openPartFixture({ shuttle });
  try {
    for (const [id, height] of [["grip", corkDiameter / 2], ["face", 0]] as const) {
      const port = fixture.port("shuttle", id);
      assertTriple(port.out, [0, -1, 0], `${id} faces down`);
      assert.ok(Math.abs(port.at[1] - height) <= 1e-12, `${id} height`);
    }
  } finally {
    fixture.close();
  }
});
