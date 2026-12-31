import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBookcase } from "./AutoMovieArchetypeBookcase";

for (const params of [
  { mass: 20, shelves: 3, width: 0.62, depth: 0.31, height: 1.06, panel: 0.018, plinth: 0.08 },
  { mass: 34, shelves: 5, width: 0.8, depth: 0.28, height: 2.02, panel: 0.02, plinth: 0.12 },
])
  test(`high detail leaves ${params.shelves} equal book bays open from the back to the front edge`, () => {
    const part = AutoMovieArchetypeBookcase.part(params);
    const shelfSites = Array.from({ length: params.shelves }, (_, i) => `shelf${i + 1}`);
    assertPartDetail(part, {
      ports: ["top", "push", ...shelfSites],
      label: `bookcase-${params.shelves}`,
    });
    const fixture = openPartFixture({ high: { part, detail: "high" } });
    try {
      const { shelves, width, depth, height, panel, plinth } = params;
      const extent = fixture.extent("high");
      assertNear(extent.min.x, -width / 2, "min x");
      assertNear(extent.max.x, width / 2, "max x");
      assertNear(extent.min.y, 0, "min y");
      assertNear(extent.max.y, height, "max y");
      assertNear(extent.min.z, -depth / 2, "min z");
      assertNear(extent.max.z, depth / 2, "max z");
      const rear = panel - depth / 2;
      const front = depth / 2;
      const pitch = (height - panel - plinth) / shelves;
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("high"));
      const drawnShelves = appearance.parts.filter(({ id }) => /shelf/.test(id));
      assert.ok(drawnShelves.length >= shelves, `expected >= ${shelves} shelf parts`);
      for (let i = 0; i < shelves; ++i) {
        const y = plinth + i * pitch;
        const top = fixture.port("high", `shelf${i + 1}`).at;
        assertNear(top[1], y + panel, `shelf${i + 1} y`);
        assertNear(top[2], (rear + front) / 2, `shelf${i + 1} z`);
      }
    } finally {
      fixture.close();
    }
  });
