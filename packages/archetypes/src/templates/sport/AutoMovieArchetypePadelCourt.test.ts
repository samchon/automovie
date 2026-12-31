import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePadelCourt } from "./AutoMovieArchetypePadelCourt";

function nearValues(actual: readonly number[], expected: readonly number[], tolerance = 1e-6): void {
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < actual.length; ++i) {
    assert.ok(
      Math.abs(actual[i]! - expected[i]!) <= tolerance,
      `index ${i}: ${actual[i]} is not within ${tolerance} of ${expected[i]}`,
    );
  }
}

test("declares a padel court with its net, walls and entry fences", () => {
  readPart(AutoMovieArchetypePadelCourt.part(), (padel) => {
    assert.ok(Math.abs(padel.weigh().mass - 8000) <= 1e-6);
    assert.deepEqual(padel.sites(), ["end", "far", "net"]);
    assert.ok(Math.abs(padel.port("net").at[1] - 0.88) <= 1e-9);
    assert.ok(Math.abs(padel.port("end").at[2] + 10) <= 1e-9);
    assert.ok(Math.abs(padel.port("far").at[2] - 10) <= 1e-9);
  });
});

test("sizes glass, fences, net and density colors from stated values", () => {
  const part = AutoMovieArchetypePadelCourt.part({
    length: 18, width: 9, wall: 2.8, step: 1.9, panel: 1.8, sheet: 0.014,
    fence: 3.1, endFence: 4.2, wire: 0.004, frame: 0.07, openingWidth: 2.2,
    openingHeight: 2.1, net: 0.82, netEnd: 0.9, netBand: 0.06,
    netBandThickness: 0.006, twine: 0.003, post: 0.06, postHeight: 1.04,
    netMesh: 0.04, mesh: 0.08, netDensity: 16, fenceDensity: 24, massKg: 7500,
    colors: { glass: "#124563", steel: "#224564", net: "#324565", band: "#424566" },
  });
  const fixture = openPartFixture({ court: part });
  try {
    assert.ok(Math.abs(fixture.weigh("court").mass - 7500) <= 1e-9);
    const scene = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "court" }, { type: "scene" },
    ));
    const colors = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
    for (const color of ["#124563", "#224564", "#324565", "#424566"]) assert.ok(colors.has(color), color);
  } finally {
    fixture.close();
  }
  readPartPieces(part, (extent, points) => {
    const wall = extent("nearBackWall");
    nearValues([wall.x.size, wall.y.size, wall.z.size], [9, 2.8, 0.014]);
    const fence = extent("farBackFence");
    nearValues([fence.x.size, fence.y.size, fence.z.size], [9, 1.4, 0.008]);
    const net = extent("netBand");
    nearValues([net.x.size, net.y.size, net.z.size], [8.88, 0.14, 0.006]);
    const mesh = points("netMeshLeft");
    const z = mesh.map(([, , value]) => value);
    assert.ok(Math.abs(Math.max(...z) - Math.min(...z) - 0.003) < 1e-6);
    assert.ok(mesh.length > 0);
  });
});

test("keeps physical dimensions, sites and ports in high detail while changing drawings", () => {
  assertPartDetail(AutoMovieArchetypePadelCourt.part(), {
    ports: ["net", "end"], label: "padel-court", state: {},
  });
});
