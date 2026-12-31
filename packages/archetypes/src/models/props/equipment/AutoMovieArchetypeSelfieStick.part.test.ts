import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { partYields } from "../../../internal/test/parts/partYields";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSelfieStick } from "./AutoMovieArchetypeSelfieStick";

test.each([1, 2.5])("refuses a stick with %i tubes", (tubes) =>
  refusePart(AutoMovieArchetypeSelfieStick.part({ tubes }), /tubes/i));

// The strap hangs 70.7 mm under the grip, and the clamp's back ends at 302.3 mm. It stands
// 18.5 mm behind the axis, and the button's face 19.6 mm before it. The flat sectors of the
// rounds leave at most 0.6 mm of the strap.
test("stands the selfie stick on its grip and moves it to every limit", () =>
  assertObjectPart(AutoMovieArchetypeSelfieStick.part(), {
    kg: 0.2,
    foot: -0.0707,
    size: [0.0714, 0.37302, 0.0381],
    tolerance: 7e-4,
    bare: ["clampOpening"],
  }));

test("weighs a selfie stick of stated sizes by its matter", () =>
  readObjects(
    { same: AutoMovieArchetypeSelfieStick.part({ gripLength: 0.11 }), fewer: AutoMovieArchetypeSelfieStick.part({ tubes: 3 }) },
    ({ weigh }) => {
      // The stated length is the reference one, so the matter has to give the reference mass.
      const { mass } = weigh("same");
      assert.ok(Math.abs(mass - 0.2) <= 0.002, `${mass} kg`);
      assert.ok(weigh("fewer").mass < 0.95 * mass, "it has four tubes less");
    },
  ));

test("draws every tube of the selfie stick by an equal share", () =>
  readObjects({ stick: AutoMovieArchetypeSelfieStick.part(), short: AutoMovieArchetypeSelfieStick.part({ tubes: 3 }) }, ({ port, site }) => {
    const drawn = { extension: 0.6 };
    for (const [id, moving] of [["stick", 6], ["short", 2]] as const) {
      for (let index: number = 1; index < moving; ++index) {
        const name = `joint:tube${index}`;
        assertTriple(port(id, name).at, [0, 0.0055, 0], `${id}: tube ${index} in`);
        assertTriple(
          port(id, name, drawn).at,
          [0, 0.0055 + (0.6 * index) / moving, 0],
          `${id}: tube ${index} out`,
        );
      }
      // The head's ball is let 1.98 mm into the lower jaw of 6 mm.
      assertTriple(site(id, "phoneMount").at, [0, 0.20132, 0], `${id}: clamp in`);
      assertTriple(site(id, "phoneMount", drawn).at, [0, 0.80132, 0], `${id}: clamp out`);
      assertTriple(site(id, "grip", drawn).at, [0, 0.055, 0], `${id}: hand stays`);
    }
  }));

test("nods the clamp of the selfie stick and presses its button apart from each other", () =>
  readObjects({ stick: AutoMovieArchetypeSelfieStick.part() }, ({ site }) => {
    // The clamp turns about the ball's middle at 187.4 mm.
    const nodded = site("stick", "phoneMount", { clampPitch: 90 });
    assertTriple(nodded.at, [0, 0.1874, 0.01392], "clamp nodded");
    assertTriple(nodded.out, [0, 0, 1], "it faces forward");
    const button = site("stick", "shutterButtonPush", { clampPitch: 90, extension: 0.8 });
    assertTriple(button.at, [0, 0.088, 0.0196], "button stays");
    assertTriple(button.out, [0, 0, 1], "it faces the thumb");
    const pressed = { shutterButton: 0.001 };
    assertTriple(site("stick", "shutterButtonPush", pressed).at, [0, 0.088, 0.0186], "pressed");
    assertTriple(site("stick", "phoneMount", pressed).at, [0, 0.20132, 0], "clamp stays");
    assertTriple(site("stick", "wristStrap").at, [0, -0.0693, 0], "wrist in the loop");
  }));

test("binds measured sheet to wristStrap in SelfieStick", () => {
  const sheet = { fabric: { bending: 0.00003, shear: 36 }, source: "sheet test" };
  const part = AutoMovieArchetypeSelfieStick.part({ sheet });
  readObjects({ stick: part }, ({ site }) => {
    for (const extension of [0, 0.3, 0.6])
      for (const clampPitch of [0, 45, 90]) {
        const state = { extension, clampPitch };
        const pitch = clampPitch * Math.PI / 180;
        assertTriple(site("stick", "wristStrap", state).at, [0, -0.0693, 0], "strap stays");
        assertTriple(site("stick", "phoneMount", state).at,
          [0, 0.1874 + extension + 0.01392 * Math.cos(pitch), 0.01392 * Math.sin(pitch)], "clamp");
      }
  });
  for (const value of Object.values(partYields(part, "wristStrap"))) {
    assert.equal(value.type, "sheet");
    assert.equal(value.along, "x");
    assert.deepEqual(value.fabric, sheet.fabric);
    assert.equal(value.source, sheet.source);
    assert.deepEqual(value.held, ["wristStrap:base"]);
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeSelfieStick.part())), []);
});

test("keeps the button on the grip as the custom clamp rides the inner tube", () =>
  readObjects({
    stick: AutoMovieArchetypeSelfieStick.part({
      tubes: 4, gripLength: 0.12, gripDiameter: 0.036, gripFloor: 0.006,
      shaftDiameter: 0.024, sectionLength: 0.18, overlap: 0.02, extension: 0.45,
      tubeWall: 0.001, tubePlay: 0.0002, neckLength: 0.015,
      headDiameter: 0.02, headSeat: 0.002, jawThickness: 0.007, pitchTravel: 70,
      clampDepth: 0.028, clampWidth: 0.036, clampHeight: 0.07, clampTravel: 0.026,
      backWidth: 0.02, bevel: 0.001, buttonDiameter: 0.014, buttonHeight: 0.004,
      buttonPlace: 0.085, buttonTravel: 0.002, buttonSeat: 0.003,
      strapRadius: 0.04, strapWidth: 0.008, strapThickness: 0.002,
    }),
  }, ({ site, port }) => {
    const state = { extension: 0.45, shutterButton: 0.002 };
    assertTriple(site("stick", "shutterButtonPush", state).at, [0, 0.085, 0.02], "button");
    assertTriple(site("stick", "phoneMount", state).at, [0, 0.676, 0], "clamp");
    assertTriple(port("stick", "joint:tube2", state).at, [0, 0.306, 0], "middle");
    assertTriple(site("stick", "wristStrap").at, [0, -0.079, 0], "strap");
  }));
