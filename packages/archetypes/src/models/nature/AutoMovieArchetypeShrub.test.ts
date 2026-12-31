import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeShrub } from "./AutoMovieArchetypeShrub";

test("dresses the stems without changing height, crown sectors or stem hinges", () => {
  const shrub = AutoMovieArchetypeShrub.part({ height: 1.524, width: 4.572, form: { stems: 3 } });
  assertPartDualDetail({ shrub });
  assertPartDetail(shrub, {
    ports: ["stem0Heart", "stem1Heart", "stem2Heart"],
    state: { stem0: 30 },
    label: "Shrub",
  });
});

test("covers the sectors of the tallest shrub of the band cleanly", () => {
  const tall = AutoMovieArchetypeShrub.part({ height: 6.096 });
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

test("a four-stem crown binds one sector to each hinge in bearing order", () => {
  const shrub = AutoMovieArchetypeShrub.create({
    source: "specimen", height: 1, width: 1.4, mass: 7, form: { stems: 4 }, detail: "high",
  });
  const { model, reader } = prepareArchetype(shrub, { tables: ["extent"], sites: [] });
  const sectors: unknown[] = [];
  AutoMovieGeometryModel.visitModelGroups(
    shrub.groups!, model.provenance.models, (e) => assert.fail(e.reason),
    ({ skinCovers }) => sectors.push(skinCovers?.crown?.[0]),
  );
  assert.deepEqual(sectors, [
    { parts: ["sector-0"], bones: ["stem-0"] },
    { parts: ["sector-1"], bones: ["stem-1"] },
    { parts: ["sector-2"], bones: ["stem-2"] },
    { parts: ["sector-3"], bones: ["stem-3"] },
  ]);
  assert.deepEqual(model.affordances.map(({ id }) => id).sort(), ["stem0", "stem1", "stem2", "stem3"]);
  const bent = { stem0: [45] };
  const upright = archetypeExtent(reader, "y", ["sector-0"]);
  assert.ok(Math.abs(upright.high - 1) <= 1e-6);
  assert.notDeepEqual(archetypeExtent(reader, "y", ["sector-0"], bent), upright);
  assert.deepEqual(archetypeExtent(reader, "y", ["sector-1"], bent), archetypeExtent(reader, "y", ["sector-1"]));
});
