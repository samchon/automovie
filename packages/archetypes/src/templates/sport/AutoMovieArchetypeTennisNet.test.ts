import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeTennisNet } from "./AutoMovieArchetypeTennisNet";

function nearValues(actual: readonly number[], expected: readonly number[], tolerance = 1e-6): void {
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < actual.length; ++i) {
    assert.ok(
      Math.abs(actual[i]! - expected[i]!) <= tolerance,
      `index ${i}: ${actual[i]} is not within ${tolerance} of ${expected[i]}`,
    );
  }
}

test("declares a tennis net with posts, top and hem sites", () => {
  readPart(AutoMovieArchetypeTennisNet.part({ hemEdges: true }), (tennis) => {
    assert.ok(Math.abs(tennis.weigh().mass - 30) <= 1e-6);
    for (const site of ["top", "leftPost", "rightPost", "hemStrap", "hemCordLeft", "hemPostRight"]) {
      assert.ok(tennis.sites().includes(site), site);
    }
    assert.ok(Math.abs(tennis.port("top").at[1] - 0.914) <= 1e-9);
  });
});

test("binds panels, posts, cords and tape to measured sizes and colors", () => {
  const part = AutoMovieArchetypeTennisNet.part({
    width: 8, height: 0.9, offset: 0.6, post: 1.1, bar: 0.08, massKg: 26, hemEdges: true,
    build: { cord: 0.008, strap: 0.04, above: 0.02, tape: 0.06, panel: 0.006, pitch: 0.05, twine: 0.002 },
    colors: { post: "#103050", tape: "#f4f6ee", net: "#173255" },
  });
  readPart(part, (net) => {
    assert.ok(Math.abs(net.weigh().mass - 26) <= 1e-9);
    net.stands("top", [0, 0.9, 0]);
    net.stands("leftPost", [4.6, 0.56, 0]);
    net.stands("rightPost", [-4.6, 0.56, 0]);
  });
  readPartPieces(part, (extent, points) => {
    nearValues([extent("post-left").x.size], [0.08]);
    nearValues([extent("strap").x.size], [0.04]);
    nearValues([extent("tape-left").z.size], [0.01]);
    nearValues([extent("net-left").z.size], [0.006]);
    const z = points("twine-left").map(([, , value]) => value);
    assert.ok(Math.abs(Math.max(...z) - Math.min(...z) - 0.002) <= 1e-4);
  });
});

test("attaches measured mesh as limp left and right sheets pinned to cords, posts and strap", () => {
  const mesh = {
    fabric: { bending: 2e-5, warp: 4000, weft: 3000 },
    source: "Authored for this test.",
    weight: 0.2,
  } as const;
  const fixture = openPartFixture({ net: AutoMovieArchetypeTennisNet.part({ mesh }) });
  try {
    const yields = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "net" }, { type: "yields" },
    ));
    assert.deepEqual(Object.keys(yields).sort(), ["net-left:net-left", "net-right:net-right"]);
    for (const [id, held] of [
      ["net-left:net-left", ["hemCordLeft", "hemPostLeft", "hemStrap"]],
      ["net-right:net-right", ["hemCordRight", "hemPostRight", "hemStrap"]],
    ] as const) {
      const give = yields[id];
      assert.ok(give?.type === "sheet", id);
      assert.deepEqual(give.fabric, mesh.fabric);
      assert.deepEqual(give.held, held);
      assert.ok(give.open! > 0.7 && give.open! < 1);
    }
  } finally {
    fixture.close();
  }
});

test("keeps physical dimensions, sites and ports in high detail while changing drawings", () => {
  assertPartDetail(AutoMovieArchetypeTennisNet.part(), {
    ports: ["top", "leftPost"], label: "tennis-net",
  });
});
