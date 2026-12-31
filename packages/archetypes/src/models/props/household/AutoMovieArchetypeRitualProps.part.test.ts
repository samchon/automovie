import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../../internal/test/parts/assertMatterMass";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeRitualProps } from "./AutoMovieArchetypeRitualProps";

test("sets the front edge of a cushion's seat on its flat face", () => {
  assertObjectPart(AutoMovieArchetypeRitualProps.part(), { kg: 1.8, size: [0.33, 0.18, 0.33], tolerance: 1e-3 });
  readObjects({ cushion: AutoMovieArchetypeRitualProps.part() }, ({ site }) => {
    // A square in the round face of 0.74 of the diameter has its corners on it.
    const side: number = (0.74 * 0.33) / Math.SQRT2;
    assertTriple(site("cushion", "seat").at, [0, 0.18, side / 2], "front edge");
  });
});

test("lays a mat with its tassels on the ground and its places from the near end on", () => {
  const mat = AutoMovieArchetypeRitualProps.part({ kind: "prayerMat" });
  // The figures stand a twentieth of the thickness over the pile.
  assertObjectPart(mat, { kg: 0.8, size: [0.7, 0.0063, 1.15 + 2 * 0.0345] });
  readObjects(
    { mat, moved: AutoMovieArchetypeRitualProps.part({ kind: "prayerMat", kneeDistance: 0.3 }) },
    ({ site, weigh }) => {
      assertTriple(site("mat", "kneeZone").at, [0, 0.006, 0.42 - 0.575], "knees");
      assertTriple(site("mat", "foreheadZone").at, [0, 0.006, 1 - 0.575], "forehead");
      assertTriple(site("moved", "kneeZone").at, [0, 0.006, 0.3 - 0.575], "moved knees");
      // Where the knees go says nothing of the mat's own mass.
      assert.ok(Math.abs(weigh("moved").mass - 0.8) < 1e-6);
    },
  );
});

test("holds an incense stick at its bare end and plants it in the ash of its burner", () => {
  const stick = AutoMovieArchetypeRitualProps.part({ kind: "incenseStick" });
  const burner = AutoMovieArchetypeRitualProps.part({ kind: "incenseBurner" });
  assertObjectPart(stick, { kg: 0.001, size: [0.004, 0.234, 0.004], tolerance: 1e-4 });
  assertObjectPart(burner, { kg: 0.8, size: [0.1, 0.067, 0.1], tolerance: 1e-3 });
  readObjects({ stick, burner }, ({ site }) => {
    assertTriple(site("stick", "grip").at, [0, 0.02, 0], "bare end");
    assertTriple(site("stick", "tip").at, [0, 0.234, 0], "ember");
    assertTriple(site("burner", "ashMount").at, [0, 0.012 + 0.005 + 0.03, 0], "ash");
  });
});

test("weighs a cushion and a mat by their matter as their references weigh", () => {
  assertMatterMass(AutoMovieArchetypeRitualProps.part({ height: 0.18 }), 1.8);
  assertMatterMass(AutoMovieArchetypeRitualProps.part({ kind: "prayerMat", width: 0.7 }), 0.8);
});

test("binds measured squeeze to body in RitualProps", () => {
  const squeeze = {
    type: "squeeze", area: 0.0002, greatest: 0.002, source: "indentation test",
    readings: [{ load: 2, depth: 0.0005 }, { load: 5, depth: 0.001 }],
  } as const;
  const part = AutoMovieArchetypeRitualProps.part({ squeeze });
  const mat = AutoMovieArchetypeRitualProps.part({ kind: "prayerMat", kneeDistance: 0.37 });
  readObjects({ cushion: part, mat }, ({ site, weigh }) => {
    assertTriple(site("cushion", "seat").at, [0, 0.18, 0.1221 / Math.SQRT2], "soft seat");
    assertTriple(site("mat", "kneeZone").at, [0, 0.006, -0.205], "knees on the mat");
    assert.ok(Math.abs(weigh("cushion").mass - 1.8) < 1e-9);
  });
  for (const value of Object.values(partYields(part, "body"))) {
    assert.deepEqual(value, squeeze);
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeRitualProps.part())), []);
});

test("spaces the three burner feet around a smaller ring under a wider floor", () => {
  const burner = AutoMovieArchetypeRitualProps.part({
    kind: "incenseBurner", diameter: 0.12, footDiameter: 0.012,
    footHeight: 0.01, build: { feet: 0.5 },
  });
  readPartPieces(burner, (extent) => {
    const offset = 0.015 * Math.sqrt(3);
    for (const [name, x, z] of [
      ["footA", 0.03, 0], ["footB", -0.015, -offset], ["footC", -0.015, offset],
    ] as const) {
      const foot = extent(name);
      assertTriple([(foot.x.low + foot.x.high) / 2, foot.y.low, (foot.z.low + foot.z.high) / 2],
        [x, 0, z], name);
      assertTriple([foot.x.size, foot.y.size, foot.z.size], [0.012, 0.01, 0.012], `${name} stock`);
    }
  });
});
