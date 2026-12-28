import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeShrub as Shrub } from "./AutoMovieArchetypeShrub";

test("dresses the stems without changing height, crown sectors or stem hinges", () => {
  const shrub = Shrub.part({ height: 1.524, width: 4.572, form: { stems: 3 } });
  assertPartDualDetail({ shrub });
  assertPartDetail(shrub, {
    ports: ["stem0Heart", "stem1Heart", "stem2Heart"],
    state: { stem0: 30 },
    label: "Shrub",
  });
});

test("covers the sectors of the tallest shrub of the band cleanly", () => {
  const tall = Shrub.part({ height: 6.096 });
  const fixture = openPartFixture({ tall });
  try {
    const extent = fixture.extent("tall");
    assert.ok(Math.abs(extent.max.y - 6.096) <= 1e-6, `height ${extent.max.y}`);
    assert.ok(extent.min.y <= 0, `roots reach ground ${extent.min.y}`);
  } finally {
    fixture.close();
  }
  assertPartDualDetail({ tall });
});
