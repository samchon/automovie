import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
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

test("keeps physical dimensions, sites and ports in high detail while changing drawings", () => {
  assertPartDetail(AutoMovieArchetypeTennisNet.part(), {
    ports: ["top", "leftPost"], label: "tennis-net",
  });
});
