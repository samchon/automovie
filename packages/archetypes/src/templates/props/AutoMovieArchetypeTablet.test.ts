import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeTablet } from "./AutoMovieArchetypeTablet";

/** The key's stroke, 8 % of the 7 mm of the case, metres. */
const STROKE: number = 0.00056;

// Apple's specification 111840. The height leaves out the key, and the drawn marks stand at
// most 0.1 mm over the glass and the shell.
test.each([["wifi", 0.477], ["cellular", 0.481]] as const)(
  "stands the tablet %s at its maker's size and mass",
  (model, kg) =>
    assertObjectPart(AutoMovieArchetypeTablet.part({ model }), {
      kg,
      size: [0.1795, 0.2486 + STROKE, 0.007],
      tolerance: 2e-4,
    }),
);

test("presses the tablet's power key flush with its top edge", () =>
  readObjects({ tablet: AutoMovieArchetypeTablet.part() }, ({ site }) => {
    const x: number = 0.36 * 0.1795;
    const pressed = { topButton: STROKE };
    assertTriple(site("tablet", "topButtonPush").at, [x, 0.2486 + STROKE, 0], "key at rest");
    assertTriple(site("tablet", "topButtonPush", pressed).at, [x, 0.2486, 0], "key pressed");
    const face = site("tablet", "face", pressed);
    assertTriple(face.at, [0, 0.1243, 0.0035], "the screen stays");
    assertTriple(face.out, [0, 0, 1], "the screen looks to the front");
    const lens = site("tablet", "lens");
    assertTriple(lens.at, [-0.42 * 0.1795, 0.95 * 0.2486, -0.0035], "lens");
    assertTriple(lens.out, [0, 0, -1], "the lens looks to the back");
  }));

test("enforces required positive specimen dimensions on tablet", () => {
  const tablet = AutoMovieArchetypeTablet.part({
    sizes: "specimen",
    width: 0,
    height: 0.24,
    thickness: 0.008,
    mass: 0.4,
  });
  const drawn = tablet.uses.drawn;
  assert.equal(drawn?.draw?.limits?.width?.source, "The specimen has a width.");
  assert.equal(drawn?.bindings?.width, 0);
});
