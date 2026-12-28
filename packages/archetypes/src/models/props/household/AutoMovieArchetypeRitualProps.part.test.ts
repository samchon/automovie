import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeRitualProps as Ritual } from "./AutoMovieArchetypeRitualProps";

test("sets the front edge of a cushion's seat on its flat face", () => {
  assertObjectPart(Ritual.part(), { kg: 1.8, size: [0.33, 0.18, 0.33], tolerance: 1e-3 });
  readObjects({ cushion: Ritual.part() }, ({ site }) => {
    // A square in the round face of 0.74 of the diameter has its corners on it.
    const side: number = (0.74 * 0.33) / Math.SQRT2;
    assertTriple(site("cushion", "seat").at, [0, 0.18, side / 2], "front edge");
  });
});

test("lays a mat with its tassels on the ground and its places from the near end on", () => {
  const mat = Ritual.part({ kind: "prayerMat" });
  // The figures stand a twentieth of the thickness over the pile.
  assertObjectPart(mat, { kg: 0.8, size: [0.7, 0.0063, 1.15 + 2 * 0.0345] });
  readObjects(
    { mat, moved: Ritual.part({ kind: "prayerMat", kneeDistance: 0.3 }) },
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
  const stick = Ritual.part({ kind: "incenseStick" });
  const burner = Ritual.part({ kind: "incenseBurner" });
  assertObjectPart(stick, { kg: 0.001, size: [0.004, 0.234, 0.004], tolerance: 1e-4 });
  assertObjectPart(burner, { kg: 0.8, size: [0.1, 0.067, 0.1], tolerance: 1e-3 });
  readObjects({ stick, burner }, ({ site }) => {
    assertTriple(site("stick", "grip").at, [0, 0.02, 0], "bare end");
    assertTriple(site("stick", "tip").at, [0, 0.234, 0], "ember");
    assertTriple(site("burner", "ashMount").at, [0, 0.012 + 0.005 + 0.03, 0], "ash");
  });
});

test("weighs a cushion and a mat by their matter as their references weigh", () => {
  assertMatterMass(Ritual.part({ height: 0.18 }), 1.8);
  assertMatterMass(Ritual.part({ kind: "prayerMat", width: 0.7 }), 0.8);
});
