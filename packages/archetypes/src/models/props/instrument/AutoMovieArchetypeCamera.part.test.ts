import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCamera as Camera } from "./AutoMovieArchetypeCamera";

// The sources of CAMERA_MODELS. The flat sectors of the round grip bar leave at most 0.25 mm of
// it, and the drawn screen stands 0.05 mm off the back.
test.each([
  ["grIII", 0.257, [0.1094, 0.0619, 0.0332]],
  ["x100vi", 0.521, [0.128, 0.0748, 0.0553]],
] as const)("stands the camera %s up at its maker's size and mass", (model, kg, size) =>
  assertObjectPart(Camera.part({ model }), { kg, size, tolerance: 3e-4 }));

test("presses the camera's shutter key and leaves its lens, screen and grips", () =>
  readObjects({ camera: Camera.part() }, ({ site }) => {
    // The grip bar is as thick as the body of 26.5 mm, and the key goes down 0.04 of that.
    const pressed = { button: 0.04 * 0.0265 };
    assertTriple(site("camera", "button").at, [-0.04145, 0.0619, 0], "key at rest");
    assertTriple(site("camera", "button", pressed).at, [-0.04145, 0.06084, 0], "key pressed");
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
  assert.equal(Camera.part({ model: "grIII" }).sites?.["viewfinder"], undefined);
  readObjects({ camera: Camera.part({ model: "x100vi" }) }, ({ site }) => {
    // Its middle is 0.28 of the width aside of the body's and 0.945 of the height up.
    const eye = site("camera", "viewfinder");
    assertTriple(eye.at, [0.05244, 0.070686, -0.0166], "viewfinder");
    assertTriple(eye.out, [0, 0, -1], "it looks to the photographer");
  });
});

test("weighs a camera of the author's own sizes by its matter", () =>
  readObjects(
    { maker: Camera.part(), wide: Camera.part({ width: 0.2 }), stated: Camera.part({ width: 0.2, kg: 0.3 }) },
    ({ weigh }) => {
      const [maker, wide] = [weigh("maker").mass, weigh("wide").mass];
      assert.ok(wide > 1.5 * maker, `${wide} kg beside ${maker} kg`);
      assert.ok(Math.abs(weigh("stated").mass - 0.3) <= 1e-9);
    },
  ));
