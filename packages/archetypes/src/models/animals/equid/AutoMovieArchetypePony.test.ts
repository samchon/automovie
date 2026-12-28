import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypePony } from "./AutoMovieArchetypePony";

test("keeps the pony's paired measurements: 51 in high, 64 in round and 722 lb", () => {
  const massKg: number = 722 * 0.45359237;
  const pony = AutoMovieArchetypePony.part({
    withersHeight: 1.2954,
    girth: 1.6256,
    massKg,
  });
  const fixture = openPartFixture({ pony });
  try {
    assert.ok(Math.abs(fixture.weigh("pony").mass - massKg) <= 1e-9);
    const extent = fixture.extent("pony");
    assert.ok(extent.max.y >= 1.2954 - 1e-6, `height ${extent.max.y}`);
    assert.ok(Math.abs(extent.min.y) <= 1e-6, `floor ${extent.min.y}`);
    assert.ok(fixture.sites("pony").includes("saddle"));
  } finally {
    fixture.close();
  }
  assertPartDualDetail({ pony });
});
