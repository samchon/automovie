import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeRitualProps } from "./AutoMovieArchetypeRitualProps";

test("declares meditation cushion with piping and incense burner with three-foot course", () => {
  const cushion = AutoMovieArchetypeRitualProps.part({ kind: "meditationCushion" });
  assert.equal(cushion.totalKg, AutoMovieArchetypeRitualProps.REFERENCE.meditationCushion.mass);
  assert.ok(cushion.uses.body && cushion.uses.lowerPiping && cushion.uses.upperPiping && cushion.sites?.seat);

  const burner = AutoMovieArchetypeRitualProps.part({ kind: "incenseBurner" });
  assert.equal(burner.totalKg, AutoMovieArchetypeRitualProps.REFERENCE.incenseBurner.mass);
  assert.ok(burner.uses.feet?.course && burner.uses.ash && burner.sites?.ashMount);
});

test("declares prayer mat with zones and comb tassel fringe, and incense stick", () => {
  const mat = AutoMovieArchetypeRitualProps.part({ kind: "prayerMat" });
  assert.ok(
    mat.uses.border &&
      mat.uses.arch &&
      mat.uses.fringeNear &&
      mat.uses.fringeFar &&
      mat.sites?.top &&
      mat.sites.kneeZone &&
      mat.sites.palmZone &&
      mat.sites.foreheadZone,
  );

  const stick = AutoMovieArchetypeRitualProps.part({ kind: "incenseStick" });
  assert.ok(stick.uses.core && stick.uses.coating && stick.uses.ember);
  assert.ok(stick.sites?.grip && stick.sites.tip);
});
