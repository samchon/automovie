import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCamera } from "./AutoMovieArchetypeCamera";

// The sources of CAMERA_MODELS. The flat sectors of the round grip bar leave at most 0.25 mm of
// it, and the drawn screen stands 0.05 mm off the back.
test.each([
  ["grIII", 0.257, [0.1094, 0.0619, 0.0332]],
  ["x100vi", 0.521, [0.128, 0.0748, 0.0553]],
] as const)("stands the camera %s up at its maker's size and mass", (model, kg, size) =>
  assertObjectPart(AutoMovieArchetypeCamera.part({ model }), { kg, size, tolerance: 3e-4 }));

test("presses the camera's shutter key and leaves its lens, screen and grips", () =>
  readObjects({ camera: AutoMovieArchetypeCamera.part() }, ({ site }) => {
    // The grip bar is as thick as the body of 26.5 mm, and the key goes down 0.04 of that.
    const pressed = { button: 0.04 * 0.0265 };
    assertTriple(site("camera", "buttonPush").at, [-0.04145, 0.0619, 0], "key at rest");
    assertTriple(site("camera", "buttonPush", pressed).at, [-0.04145, 0.06084, 0], "key pressed");
    for (const [name, at, out, along] of [
      ["lens", [0.01325, 0.03095, 0.01995], [0, 0, 1], undefined],
      ["face", [0.01325, 0.03095, -0.01325], [0, 0, -1], [-1, 0, 0]],
      ["grip", [-0.04145, 0.03095, 0], [-1, 0, 0], [0, 1, 0]],
      ["support", [0.0547, 0.03095, 0.006625], [0, -1, 0], [0, 0, 1]],
    ] as const) {
      const read = site("camera", name, pressed);
      assertTriple(read.at, at, `${name} place`);
      assertTriple(read.out, out, `${name} way`);
      if (along !== undefined) assertTriple(read.along, along, `${name} lie`);
    }
  }));

test("gives a viewfinder only to the camera that has one", () => {
  assert.equal(AutoMovieArchetypeCamera.part({ model: "grIII" }).sites?.["viewfinder"], undefined);
  readObjects({ camera: AutoMovieArchetypeCamera.part({ model: "x100vi" }) }, ({ site }) => {
    // Its middle is 0.28 of the width aside of the body's and 0.945 of the height up.
    const eye = site("camera", "viewfinder");
    assertTriple(eye.at, [0.05244, 0.070686, -0.0166], "viewfinder");
    assertTriple(eye.out, [0, 0, -1], "it looks to the photographer");
  });
});

test("weighs a camera of the author's own sizes by its matter", () =>
  readObjects(
    { maker: AutoMovieArchetypeCamera.part(), wide: AutoMovieArchetypeCamera.part({ width: 0.2 }), stated: AutoMovieArchetypeCamera.part({ width: 0.2, kg: 0.3 }) },
    ({ weigh }) => {
      const [maker, wide] = [weigh("maker").mass, weigh("wide").mass];
      assert.ok(wide > 1.5 * maker, `${wide} kg beside ${maker} kg`);
      assert.ok(Math.abs(weigh("stated").mass - 0.3) <= 1e-9);
    },
  ));

test.each([[0.026, 0.041], [0.03, 0.041], [0.03, 0.047]] as const)(
  "the %d m body sets shutter travel independently of the %d m camera depth",
  (thickness, depth) => {
    const camera = AutoMovieArchetypeCamera.part({
      width: 0.12, height: 0.07, thickness, depth,
      build: {
        lens: { ...AutoMovieArchetypeCamera.BUILD.lens, x: 0.08, y: -0.04 },
        shutter: { ...AutoMovieArchetypeCamera.BUILD.shutter, travel: 0.05 },
      },
    });
    readObjects({ camera }, ({ site }) => {
      for (const button of [0, 0.025 * thickness, 0.05 * thickness]) {
        assertTriple(site("camera", "buttonPush", { button }).at,
          [(thickness - 0.12) / 2, 0.07 - button, 0], "shutter");
        assertTriple(site("camera", "lens", { button }).at,
          [thickness / 2 + 0.0096, 0.0322, depth - thickness / 2], "offset lens");
        assertTriple(site("camera", "face", { button }).at,
          [thickness / 2, 0.035, -thickness / 2], "screen");
      }
    });
    readPart(camera, (held) => held.refuses({ button: 0.05 * thickness + 0.0001 }));
  },
);

test("enforces lens-before-body depth limit and specimen positive limits", () => {
  const flat = AutoMovieArchetypeCamera.part({
    sizes: "specimen",
    width: 0.115,
    height: 0.07,
    thickness: 0.03,
    depth: 0.03,
    mass: 0.35,
  });
  assert.equal(flat.draw?.limits?.depth?.source, "The lens stands before the body.");
  assert.equal(flat.draw?.limits?.depth?.minimum, "thickness");
  assert.equal(flat.draw?.limits?.mass?.source, "The specimen has a mass.");
});
