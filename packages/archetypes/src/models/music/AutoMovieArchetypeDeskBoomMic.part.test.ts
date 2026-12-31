import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDeskBoomMic } from "./AutoMovieArchetypeDeskBoomMic";

// Under the desk's top the clamp reaches 42 mm, and the elbow's ball ends at 0.403 m. From the
// spine at -12 mm it goes to the pop filter's face at 0.601 m. The flat sectors of the rounds
// leave at most 1.1 mm of the filter.
test("clamps the desk boom to a table and moves each of its joints to both limits", () =>
  assertObjectPart(AutoMovieArchetypeDeskBoomMic.part(), {
    kg: 1.6,
    foot: -0.042,
    size: [0.14, 0.445, 0.613],
    tolerance: 1.2e-3,
  }));

test("faces the arm grip along the free length of a 3:4 boom", () => {
  const sizes = { ...AutoMovieArchetypeDeskBoomMic.REFERENCE, lowerRise: 0.3, lowerReach: 0.4 };
  readObjects({ boom: AutoMovieArchetypeDeskBoomMic.part({ lowerRise: 0.3, lowerReach: 0.4 }) }, ({ compiler, site }) => {
    const grip = site("boom", "armGrip");
    assertTriple(grip.along, [0, 0.6, 0.8], "arm");
    assertTriple(grip.out, [1, 0, 0], "side");
    const model = compiler.model.product(AutoMovieArchetypeDeskBoomMic.create(sizes), { type: "affordances" });
    assert.ok(model.success, JSON.stringify(model.success ? [] : model.errors));
    const contact = model.value.find(({ id }) => id === "armGrip")?.surface;
    assert.ok(contact?.type === "line");
    const length = Math.abs(contact.points[1]!.x - contact.points[0]!.x);
    assert.ok(Math.abs(length - 0.5 * AutoMovieArchetypeDeskBoomMic.BUILD.springs.lower.from) < 1e-8);
  });
});

test("weighs a desk boom of stated sizes by its matter", () =>
  readObjects({ boom: AutoMovieArchetypeDeskBoomMic.part({ micLength: 0.16 }) }, ({ weigh }) => {
    // The stated length is the reference one, so the matter has to give the reference mass.
    const { mass } = weigh("boom");
    assert.ok(Math.abs(mass - 1.6) <= 0.016, `${mass} kg`);
  }));

test("carries the microphone of the desk boom through every joint below it", () =>
  readObjects({ boom: AutoMovieArchetypeDeskBoomMic.part() }, ({ site }) => {
    // The shoulder is 92 mm high and 35 mm in, the elbow at 392 and 185 mm, the arm's end at 312
    // and 465 mm, and the microphone hangs 50 mm under it.
    const rest = site("boom", "micMount");
    assertTriple(rest.at, [0, 0.262, 0.465], "microphone");
    assertTriple(rest.out, [0, 0, 1], "it looks to the speaker");
    const angle: number = Math.PI / 18;
    /** A nod of ten degrees about a point of the arm. */
    const nodded = (y: number, z: number) =>
      [
        0,
        y + (0.262 - y) * Math.cos(angle) - (0.465 - z) * Math.sin(angle),
        z + (0.262 - y) * Math.sin(angle) + (0.465 - z) * Math.cos(angle),
      ] as const;
    for (const [joint, at] of [
      ["lowerPitch", nodded(0.092, 0.035)],
      ["upperPitch", nodded(0.392, 0.185)],
      ["headTilt", nodded(0.312, 0.465)],
    ] as const) {
      const moved = site("boom", "micMount", { [joint]: 10 });
      assertTriple(moved.at, at, `microphone by ${joint}`);
      assertTriple(moved.out, [0, -Math.sin(angle), Math.cos(angle)], `${joint} nods down`);
    }
    assertTriple(site("boom", "micMount", { baseYaw: 90 }).at, [0.43, 0.262, 0.035], "swung round");
  }));

test("takes the pop filter off the desk boom and leaves its microphone", () =>
  readObjects({ boom: AutoMovieArchetypeDeskBoomMic.part() }, ({ site }) => {
    const off = { popRemoval: 0.1 };
    assertTriple(site("boom", "popFilterFace").at, [0, 0.262, 0.601], "filter");
    assertTriple(site("boom", "popFilterFace", off).at, [0, 0.262, 0.701], "filter off");
    assertTriple(site("boom", "micMount", off).at, [0, 0.262, 0.465], "microphone stays");
    const every = { baseYaw: 30, lowerPitch: 10, upperPitch: 10, headTilt: 10 };
    const clamp = site("boom", "deskClamp", every);
    assertTriple(clamp.at, [0, 0, 0.035], "clamp stays");
    assertTriple(clamp.out, [0, -1, 0], "it bears on the desk");
    // The lower arm rises 300 mm on 150 mm, and its free part is 0.55 of it.
    const slope: number = Math.sqrt(5);
    const grip = site("boom", "armGrip");
    assertTriple(grip.at, [0, 0.1745, 0.07625], "hand on the arm");
    assertTriple(grip.along, [0, 2 / slope, 1 / slope], "it runs along the arm");
    assertTriple(grip.out, [1, 0, 0], "the palm comes from the side");
  }));

test("the boom supports the microphone below the ring and the filter beyond its grille", () =>
  readObjects({
    studio: AutoMovieArchetypeDeskBoomMic.part({
      jawThickness: 0.01, clampDepth: 0.08, clampWidth: 0.07, postHeight: 0.08,
      lowerRise: 0.3, lowerReach: 0.23, upperDrop: 0.08, upperReach: 0.24,
      micLength: 0.18, micDiameter: 0.05, popDiameter: 0.16, popGap: 0.03, popThickness: 0.01,
      build: { ring: { ...AutoMovieArchetypeDeskBoomMic.BUILD.ring, radius: 0.6 } }, kg: 1.85,
    }),
  }, ({ site, weigh }) => {
    assertTriple(site("studio", "micMount").at, [0, 0.28, 0.51], "capsule centre");
    assertTriple(site("studio", "popFilterFace").at, [0, 0.28, 0.64], "filter");
    assert.ok(Math.abs(weigh("studio").mass - 1.85) <= 1e-9);
  }));
