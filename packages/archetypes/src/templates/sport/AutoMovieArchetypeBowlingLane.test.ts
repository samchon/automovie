import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBowlingLane } from "./AutoMovieArchetypeBowlingLane";

test("declares a ten-pin lane with approach, gutters and pin spots", () => {
  readPart(AutoMovieArchetypeBowlingLane.part(), (lane) => {
    assert.ok(Math.abs(lane.weigh().mass - 1000) <= 1e-6);
    for (const site of ["approach", "lane", "leftGutter", "rightGutter", "foulLine", "pin1", "pin10"]) {
      assert.ok(lane.sites().includes(site), site);
    }
    lane.stands("foulLine", [0, 0, 0], [0, 0, 1]);
  });
});

test("sets all ten pin spots on equilateral rows and honors colors", () => {
  const sizes = {
    width: 1.1, headpin: 18, pit: 1.2, approach: 4, foulLine: 0.04, gutter: 0.2,
    gutterDrop: 0.06, slab: 0.12, spot: 0.032, inlay: 0.001, massKg: 888,
    colors: { approach: "#734123", foulLine: "#212121", lane: "#f7b539", gutters: "#377091", pins: "#531439" },
  };
  const lane = AutoMovieArchetypeBowlingLane.part({ ...sizes, spacing: { dimension: "pitch" } });
  readPart(AutoMovieArchetypePart.use(lane, {
    draw: { family: "spots", units: { pitch: "m" }, fixed: { pitch: 0.3 } },
  }), (built) => {
    assert.ok(Math.abs(built.weigh().mass - 888) <= 1e-9);
    built.stands("approach", [0, 0, -2]);
    built.stands("lane", [0, 0, 9.6]);
    built.stands("leftGutter", [0.65, -0.06, 9.6]);
    built.stands("rightGutter", [-0.65, -0.06, 9.6]);
    const rise = Math.sqrt(0.3 * 0.3 - 0.15 * 0.15);
    const rows = [[0], [0.15, -0.15], [0.3, 0, -0.3], [0.45, 0.15, -0.15, -0.45]];
    let pin = 1;
    for (const [row, xs] of rows.entries()) {
      for (const x of xs) built.stands(`pin${pin++}`, [x, 0.001, 18 + row * rise], [0, 1, 0]);
    }
  });
  const fixture = openPartFixture({ fixed: AutoMovieArchetypeBowlingLane.part({ ...sizes, spacing: 0.3 }) });
  try {
    const scene = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "fixed" }, { type: "scene" },
    ));
    const hexes = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
    for (const color of Object.values(sizes.colors)) assert.ok(hexes.has(color), color);
  } finally {
    fixture.close();
  }
  readPartPieces(AutoMovieArchetypeBowlingLane.part({ ...sizes, spacing: 0.3 }), (extent) => {
    const foul = extent("foulLine");
    assert.ok(Math.abs(foul.z.low + 0.04) <= 1e-9);
    assert.ok(Math.abs(foul.z.high) <= 1e-9);
    assert.ok(Math.abs(foul.y.low + 0.12) <= 1e-9);
    assert.ok(Math.abs(extent("pin10").x.size - 0.064) <= 1e-9);
  });
});

test("keeps physical dimensions, sites and ports in high detail while changing drawings", () => {
  assertPartDetail(AutoMovieArchetypeBowlingLane.part(), {
    ports: ["foulLine", "lane"], label: "bowling-lane",
  });
});
