import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStylus } from "./AutoMovieArchetypeStylus";

// The sources of STYLUS_MODELS. The button stands 0.6 mm over the barrel, whose flat sectors
// leave at most 0.15 mm of its round.
test.each([
  ["surfacePen", 0.145, 0.0095, 0.02],
  ["proPen2", 0.155, 0.015, 0.015],
] as const)("lays the stylus %s at its maker's size and mass", (model, length, diameter, kg) =>
  readObjects({ pen: AutoMovieArchetypeStylus.part({ model }) }, ({ weigh, extent }) => {
    const { mass } = weigh("pen");
    assert.ok(Math.abs(mass - kg) <= 1e-9, `${mass} kg`);
    const { min, max } = extent("pen");
    assertTriple([min.x, min.y, min.z], [-diameter / 2, 0, 0], "low corner", 1.5e-4);
    assertTriple([max.x, max.y, max.z], [diameter / 2, diameter + 0.0006, length], "high corner", 1.5e-4);
  }));

test("presses the stylus button and leaves its tip and eraser", () =>
  readObjects({ pen: AutoMovieArchetypeStylus.part() }, ({ site }) => {
    const pressed = { sideButton: 0.00025 };
    assertTriple(site("pen", "sideButtonPush").at, [0, 0.0101, 0.1], "button at rest", 1e-9);
    assertTriple(
      site("pen", "sideButtonPush", pressed).at,
      [0, 0.00985, 0.1],
      "button pressed",
      1e-9,
    );
    for (const [name, z, out] of [
      ["tip", 0.145, [0, 0, 1]],
      ["eraserEnd", 0, [0, 0, -1]],
      ["grip", 0.1215, [0, 1, 0]],
    ] as const) {
      const read = site("pen", name, pressed);
      assertTriple(read.at, [0, 0.00475, z], `${name} place`);
      assertTriple(read.out, out, `${name} way`);
    }
    assertTriple(site("pen", "grip").along, [0, 0, 1], "the grip runs along the pen");
  }));

test("supports specimen sizes, exposes stationary sideButton site and rejects conflicts", () => {
  const pen = AutoMovieArchetypeStylus.part({
    sizes: "specimen",
    length: 0.17,
    diameter: 0.011,
    kg: 0.018,
    noseLength: 0.02,
    eraserLength: 0.008,
    buttonLength: 0.03,
    buttonWidth: 0.004,
    buttonRise: 0.001,
    buttonSetback: 0.06,
    buttonTravel: 0.0004,
  });
  readObjects({ pen }, ({ site, weigh }) => {
    assert.ok(Math.abs(weigh("pen").mass - 0.018) <= 1e-9);
    assertTriple(site("pen", "sideButton").at, [0, 0.012, 0.11], "stationary sideButton");
  });
  for (const params of [
    { model: "surfacePen" as const, length: 0.155 },
    { model: "proPen2" as const, sizes: "specimen" as const, length: 0.15, diameter: 0.012, kg: 0.018 },
    { buttonSetback: 0.02 },
    { buttonSetback: 0.14 },
  ]) {
    assert.throws(() => readObjects({ bad: AutoMovieArchetypeStylus.part(params) }, ({ weigh }) => weigh("bad")));
  }
});
