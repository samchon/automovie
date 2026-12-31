import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHoseLine } from "./AutoMovieArchetypeHoseLine";

/** The bail's bar over and before its hinge, as it leans by 45 of its 90 degrees, metres. */
const LEAN: number = 0.065 * Math.SQRT1_2;

// The bail is 90 mm wide with arms of 10 mm. Its bar is square at low detail and round at high, so
// the height is known within 1.1 mm.
test("lays the hose line straight and moves its bend and its bail", () =>
  assertObjectPart(AutoMovieArchetypeHoseLine.part(), {
    kg: 9,
    size: [0.1, 0.035 + LEAN + (0.005 + 0.005 * Math.SQRT2) / 2, 3],
    foot: -0.035,
    tolerance: 2e-3,
  }));

test("bends the hose behind the coupling and swings the bail over the nozzle", () =>
  readObjects({ hose: AutoMovieArchetypeHoseLine.part() }, ({ site, port }) => {
    assertTriple(site("hose", "backup").at, [0, 0, 1.75], "backup at rest");
    // The bend is 2.72 m from the tail and 0.97 m from the backup's hands.
    const [sine, cosine] = [0.5, Math.sqrt(3) / 2];
    const aside = site("hose", "backup", { flex: 30 });
    assertTriple(aside.at, [-0.97 * sine, 0, 2.72 - 0.97 * cosine], "run bent aside");
    const raised = site("hose", "backup", { flexPitch: 30 });
    assertTriple(raised.at, [0, 0.97 * sine, 2.72 - 0.97 * cosine], "run raised");
    assertTriple(site("hose", "tip", { flex: 30, flexPitch: 30 }).at, [0, 0, 3], "nozzle");

    const tail = port("hose", "tail", { flex: 30 });
    assertTriple(tail.at, [-2.72 * sine, 0, 2.72 - 2.72 * cosine], "tail");
    assertTriple(tail.out, [-sine, 0, -cosine], "the next length goes on from it");

    assertTriple(site("hose", "bailTip").at, [0, LEAN, 2.92 + LEAN], "bail shut");
    assertTriple(site("hose", "bailTip", { bail: 90 }).at, [0, LEAN, 2.92 - LEAN], "bail open");
    assertTriple(site("hose", "bailTip", { flex: 45 }).at, [0, LEAN, 2.92 + LEAN], "bail stays");
  }));

test("draws the length and the nozzle of the hose line", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeHoseLine.part(drawn), {
    length: { band: trialBand(2, 4), read: ({ site }) => site("tip")[2] },
    nozzle: {
      band: trialBand(0.2, 0.35),
      // The coupling of 30 mm ends where the nozzle begins.
      read: ({ site }) => site("tip")[2] - site("coupling")[2] - 0.03,
    },
  }));

test("weighs a hose line of the estimated sizes with its water", () =>
  readObjects({ same: AutoMovieArchetypeHoseLine.part({ length: 3 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 9) <= 0.1, `${mass} kg`);
  }));

test("binds measured line properties to hose in HoseLine", () => {
  const matter = { stretch: null, bend: 0.0004, twist: 0.0002, damping: 0.9, source: "line test" };
  const part = AutoMovieArchetypeHoseLine.part({ matter });
  readObjects({ soft: part, rigid: AutoMovieArchetypeHoseLine.part() }, ({ site }) => {
    for (const bail of [0, 45, 90]) {
      assertTriple(site("soft", "tip", { bail }).at, [0, 0, 3], "tip stays");
      assertTriple(site("soft", "coupling", { bail }).at, site("rigid", "coupling").at, "coupling stays");
      const angle = (45 + bail) * Math.PI / 180;
      assertTriple(site("soft", "bailTip", { bail }).at,
        [0, 0.065 * Math.sin(angle), 2.92 + 0.065 * Math.cos(angle)], "bail on the measured hose");
    }
  });
  for (const value of Object.values(partYields(part, "hose"))) {
    assert.equal(value.type, "cord");
    assert.deepEqual(value.matter, matter);
    assert.deepEqual(value.held, ["hose:base"]);
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeHoseLine.part())), []);
  assert.deepEqual(Object.keys(part.controls!), ["bail"]);
});
