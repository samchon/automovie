import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeGamepad as Gamepad } from "./AutoMovieArchetypeGamepad";

const SINE: number = 0.3420201433256687;
const COSINE: number = 0.9396926207859084;

// From the handles' ends at -97.5 mm to the triggers' tips at 46.6 mm. The flat end of a leaning
// handle in the low form reaches 1.3 mm farther.
test("lays the gamepad on its handles", () =>
  assertObjectPart(Gamepad.part(), {
    kg: 0.25,
    size: [0.15, 0.05, 0.1441],
    tolerance: 1.5e-3,
  }));

test("presses one gamepad button alone", () =>
  readObjects({ pad: Gamepad.part() }, ({ site }) => {
    const pressed = { buttonSouth: 0.002 };
    // The four lie 8.8 mm from their middle, and an arm's middle 7.26 mm from the cross's.
    for (const [name, x, y, z] of [
      ["buttonSouth", -0.045, 0.0372, 0.00095],
      ["buttonNorth", -0.045, 0.0392, 0.01855],
      ["buttonWest", -0.0362, 0.0392, 0.00975],
      ["buttonEast", -0.0538, 0.0392, 0.00975],
      ["dPadUp", 0.045, 0.0392, 0.01701],
      ["dPadLeft", 0.05226, 0.0392, 0.00975],
    ] as const)
      assertTriple(site("pad", name, pressed).at, [x, y, z], name);
    assertTriple(site("pad", "buttonSouth").at, [-0.045, 0.0392, 0.00095], "south at rest");
  }));

test("tilts one gamepad stick two ways and leaves the other one", () =>
  readObjects({ pad: Gamepad.part() }, ({ site }) => {
    const [x, y, z, reach] = [0.03, 0.035, -0.013, 0.015];
    assertTriple(site("pad", "leftStick").at, [x, y + reach, z], "at rest");
    assertTriple(
      site("pad", "leftStick", { leftStickPitch: 20 }).at,
      [x, y + reach * COSINE, z + reach * SINE],
      "pitched to the front",
    );
    assertTriple(
      site("pad", "leftStick", { leftStickRoll: 20 }).at,
      [x - reach * SINE, y + reach * COSINE, z],
      "rolled to the right",
    );
    assertTriple(
      site("pad", "rightStick", { leftStickPitch: 20, leftStickRoll: 20 }).at,
      [-x, y + reach, z],
      "the other one stays",
    );
  }));

test("pulls one gamepad trigger down about its hinge", () =>
  readObjects({ pad: Gamepad.part() }, ({ site }) => {
    // The hinge stands 21 mm up and 28.6 mm ahead, 4.9 mm below and 10.8 mm behind the face.
    assertTriple(site("pad", "leftTriggerFace").at, [0.05, 0.0259, 0.0394], "at rest");
    const pulled = { leftTrigger: 20 };
    const face = site("pad", "leftTriggerFace", pulled);
    assertTriple(
      face.at,
      [
        0.05,
        0.021 + 0.0049 * COSINE - 0.0108 * SINE,
        0.0286 + 0.0049 * SINE + 0.0108 * COSINE,
      ],
      "pulled",
    );
    assertTriple(face.out, [0, COSINE, SINE], "it turns to the front");
    assertTriple(
      site("pad", "rightTriggerFace", pulled).at,
      [-0.05, 0.0259, 0.0394],
      "the other one stays",
    );
  }));

test("leans both gamepad handles outward to the back", () =>
  readObjects({ pad: Gamepad.part() }, ({ site }) => {
    // Each runs 5.6 mm aside over 84 mm.
    const length: number = Math.hypot(0.0056, 0.084);
    for (const [name, sign] of [["leftGrip", 1], ["rightGrip", -1]] as const) {
      const { at, out, along } = site("pad", name);
      assertTriple(at, [sign * 0.0532, 0.019, -0.0555], `${name} place`);
      assertTriple(out, [0, 1, 0], `${name} way`);
      assertTriple(along, [(sign * 0.0056) / length, 0, -0.084 / length], `${name} axis`);
    }
  }));
