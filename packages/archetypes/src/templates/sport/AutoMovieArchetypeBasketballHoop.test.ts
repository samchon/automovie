import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBasketballHoop } from "./AutoMovieArchetypeBasketballHoop";

test("declares a basketball hoop with board, ring, rim and net sites", () => {
  readPart(
    AutoMovieArchetypeBasketballHoop.part({ pole: { radius: 0.08, behind: 0.9 }, hemLoops: true }),
    (hoop) => {
      assert.ok(Math.abs(hoop.weigh().mass - 40) <= 1e-6);
      for (const site of ["board", "rimMouth", "rimGrip", "leftRimGrip", "rightRimGrip", "loop0"]) {
        assert.ok(hoop.sites().includes(site), `missing ${site}`);
      }
      assert.ok(Math.abs(hoop.port("rimMouth").at[1] - (3.05 - 0.009)) <= 1e-9);
    },
  );
});

test("places grips and net loops about the same rim and divides stated mass", () => {
  const sizes = { ring: 0.46, bar: 0.02, height: 3, offset: 0.15, hemLoops: true };
  readPart(AutoMovieArchetypeBasketballHoop.part({ ...sizes, hold: 90, basket: { loops: 4 } }), (hoop) => {
    hoop.stands("leftRimGrip", [0.24, 2.99, 0.38], [1, 0, 0]);
    hoop.stands("rightRimGrip", [-0.24, 2.99, 0.38], [-1, 0, 0]);
    hoop.stands("loop1", [0.24, 2.98, 0.38]);
  });
  const part = AutoMovieArchetypeBasketballHoop.part({
    width: 1.8, board: 1.05, thickness: 0.04, height: 3, ring: 0.46, bar: 0.02,
    offset: 0.15, drop: 0.2, hold: 90, massKg: 52, hemLoops: true,
    basket: { loops: 4, length: 0.42, mouth: 0.28, twine: 0.004, pitch: 0.08 },
    pole: { radius: 0.08, behind: 0.9 },
    colors: { board: "#ddeecc", pole: "#222222", ring: "#d82a00", net: "#ececeb" },
  });
  const fixture = openPartFixture({ hoop: part });
  try {
    assert.ok(Math.abs(fixture.weigh("hoop").mass - 52) <= 1e-9);
    assert.ok(Math.abs(fixture.port("hoop", "board").at[1] - 3.325) <= 1e-9);
    const scene = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "hoop" }, { type: "scene" },
    ));
    const hexes = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
    for (const color of ["#ddeecc", "#222222", "#d82a00", "#ececeb"]) assert.ok(hexes.has(color), color);
  } finally {
    fixture.close();
  }
  readPartPieces(part, (extent) => {
    const board = extent("backboard");
    assert.ok(Math.abs(board.x.size - 1.8) <= 1e-4);
    assert.ok(Math.abs(board.y.low - 2.8) <= 1e-4);
    assert.ok(Math.abs(board.y.high - 3.85) <= 1e-4);
    const arm = extent("poleArm");
    assert.ok(Math.abs(arm.z.low + 0.9) <= 1e-4);
    assert.ok(Math.abs(arm.z.high + 0.04) <= 1e-4);
    assert.ok(Math.abs(extent("net").y.high - 2.98) <= 1e-4);
  });
});

test("refuses hem loops without a basket", () => {
  refusePart(AutoMovieArchetypeBasketballHoop.part({ basket: null, hemLoops: true }), /hemLoops/);
  readPart(AutoMovieArchetypeBasketballHoop.part({ basket: null }), (hoop) => {
    assert.deepEqual(hoop.sites(), ["board", "leftRimGrip", "rightRimGrip", "rimGrip", "rimMouth"]);
  });
});

test("attaches measured mesh as a limp sheet pinned to the rim loops", () => {
  const mesh = {
    fabric: { bending: 2e-5, warp: 4000, weft: 3000 },
    source: "Authored for this test.",
    mass: 0.1,
  } as const;
  const fixture = openPartFixture({
    hoop: AutoMovieArchetypeBasketballHoop.part({ basket: { loops: 8 }, mesh }),
  });
  try {
    const yields = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "hoop" }, { type: "yields" },
    ));
    const entries = Object.values(yields);
    assert.ok(entries.length > 0 && Object.keys(yields).every((key) => key.startsWith("net:")));
    for (const give of entries) {
      assert.ok(give?.type === "sheet");
      assert.deepEqual(give.fabric, mesh.fabric);
      assert.equal(give.held.length, 8);
      assert.ok(give.open! > 0.7 && give.open! < 1);
    }
  } finally {
    fixture.close();
  }
});

test("keeps physical dimensions, sites and ports in high detail while changing drawings", () => {
  assertPartDetail(AutoMovieArchetypeBasketballHoop.part({ pole: { radius: 0.08, behind: 0.9 } }), {
    ports: ["board", "rimMouth"], label: "basketball-hoop",
  });
});
