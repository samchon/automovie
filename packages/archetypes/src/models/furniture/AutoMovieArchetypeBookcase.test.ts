import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { assertDrawnBounds } from "../../internal/test/archetypes/assertDrawnBounds";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBookcase } from "./AutoMovieArchetypeBookcase";

for (const params of [
  { mass: 20, shelves: 3, width: 0.62, depth: 0.31, height: 1.06, panel: 0.018, plinth: 0.08 },
  { mass: 34, shelves: 5, width: 0.8, depth: 0.28, height: 2.02, panel: 0.02, plinth: 0.12 },
])
  test(`high detail leaves ${params.shelves} equal book bays open from the back to the front edge`, () => {
    const detail = assertDetailSelection(
      (options) => AutoMovieArchetypeBookcase.create({ ...params, ...options }), "shelf", [],
    );
    const { site } = prepareArchetype(detail.high);
    const { shelves, width, depth, height, panel, plinth } = params;
    const half = width / 2 - panel;
    const rear = panel - depth / 2;
    const front = depth / 2;
    const pitch = (height - panel - plinth) / shelves;
    assertDrawnBounds(detail, "plinth", [-half, 0, rear], [half, plinth, front]);
    assertDrawnBounds(detail, "roof", [-half, height - panel, rear], [half, height, front]);
    assert.equal([...detail.drawn].filter((name) => name.startsWith("shelf-")).length, shelves);
    for (let i = 0; i < shelves; ++i) {
      const y = plinth + i * pitch;
      const part = `shelf-${i + 1}`;
      assertDrawnBounds(detail, part, [-half, y, rear], [half, y + panel, front]);
      const top = site(`shelf${i + 1}`);
      assertNear(top.y, y + panel, part);
      assertNear(top.z, (rear + front) / 2, part);
      assert.ok(detail.after(part).every((p) => p.x + p.y + p.z < half + y + panel + front));
    }
  });
