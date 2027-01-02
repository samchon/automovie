import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeVolleyballNet } from "./AutoMovieArchetypeVolleyballNet";

function nearValues(actual: readonly number[], expected: readonly number[], tolerance = 1e-6): void {
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < actual.length; ++i) {
    assert.ok(
      Math.abs(actual[i]! - expected[i]!) <= tolerance,
      `index ${i}: ${actual[i]} is not within ${tolerance} of ${expected[i]}`,
    );
  }
}

test("declares a volleyball net at its class height with top and post sites", () => {
  readPart(AutoMovieArchetypeVolleyballNet.part({ net: "women", hemEdges: true }), (net) => {
    assert.ok(Math.abs(net.weigh().mass - 40) <= 1e-6);
    for (const site of ["top", "leftPost", "rightPost", "hemTop", "hemFootLeft", "hemFootRight"]) {
      assert.ok(net.sites().includes(site), site);
    }
    assert.ok(Math.abs(net.port("top").at[1] - 2.24) <= 1e-9);
  });
});

test("sizes class height, posts, antennae, band and string mesh from stated values", () => {
  const part = AutoMovieArchetypeVolleyballNet.part({
    net: "women", width: 9, height: 2.3, offset: 0.7, board: 0.9, post: 2.55,
    massKg: 38, postDiameter: 0.08, meshDepth: 0.004, antennaRadius: 0.006, hemEdges: true,
    build: { side: 4.2, antenna: 0.75, band: 0.065, pitch: 0.1, twine: 0.003 },
    colors: { post: "#144239", band: "#e6ecf5", net: "#20252d", antenna: "#b72518" },
  });
  const fixture = openPartFixture({ net: part });
  try {
    assert.ok(Math.abs(fixture.weigh("net").mass - 38) <= 1e-9);
    const scene = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "net" }, { type: "scene" },
    ));
    const hexes = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
    for (const color of ["#144239", "#e6ecf5", "#20252d", "#b72518"]) assert.ok(hexes.has(color), color);
  } finally {
    fixture.close();
  }
  readPartPieces(part, (extent, points) => {
    nearValues([extent("postLeft").x.size], [0.08]);
    assert.ok(Math.abs(extent("antennaLeft").y.high - 3.05) <= 1e-4);
    nearValues([extent("antennaRight").x.size], [0.012]);
    nearValues([extent("netBand").x.size, extent("netBand").y.size, extent("netBand").z.size], [9, 0.065, 0.01]);
    const z = points("twine").map(([, , value]) => value);
    assert.ok(Math.abs(Math.max(...z) - Math.min(...z) - 0.003) <= 1e-4);
    assert.ok(points("twine").length > 0);
  });
});

test("attaches measured mesh as a limp sheet pinned to the top tape and bottom corners", () => {
  const mesh = {
    fabric: { bending: 2e-5, warp: 4000, weft: 3000 },
    source: "Authored for this test.",
    weight: 0.2,
  } as const;
  const fixture = openPartFixture({ net: AutoMovieArchetypeVolleyballNet.part({ mesh }) });
  try {
    const yields = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "net" }, { type: "yields" },
    ));
    assert.deepEqual(Object.keys(yields), ["mesh:mesh"]);
    const give = yields["mesh:mesh"];
    assert.ok(give?.type === "sheet");
    assert.deepEqual(give.fabric, mesh.fabric);
    assert.deepEqual([...give.held].sort(), ["hemFootLeft", "hemFootRight", "hemTop"]);
    assert.ok(give.open! > 0.7 && give.open! < 1);
  } finally {
    fixture.close();
  }
});

test("keeps physical dimensions, sites and ports in high detail while changing drawings", () => {
  assertPartDetail(AutoMovieArchetypeVolleyballNet.part(), {
    ports: ["top", "leftPost"], label: "volleyball-net",
  });
});
