import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeGamepad } from "./AutoMovieArchetypeGamepad";

const SINE: number = 0.3420201433256687;
const COSINE: number = 0.9396926207859084;

// From the handles' ends at -97.5 mm to the triggers' tips at 46.6 mm. The flat end of a leaning
// handle in the low form reaches 1.3 mm farther.
test("lays the gamepad on its handles", () =>
  assertObjectPart(AutoMovieArchetypeGamepad.part(), {
    kg: 0.25,
    size: [0.15, 0.05, 0.1441],
    tolerance: 1.5e-3,
  }));

test("presses one gamepad button alone", () =>
  readObjects({ pad: AutoMovieArchetypeGamepad.part() }, ({ site }) => {
    const pressed = { buttonSouth: 0.002 };
    // The four lie 8.8 mm from their middle, and an arm's middle 7.26 mm from the cross's.
    for (const [name, x, y, z] of [
      ["buttonSouthPush", -0.045, 0.0372, 0.00095],
      ["buttonNorthPush", -0.045, 0.0392, 0.01855],
      ["buttonWestPush", -0.0362, 0.0392, 0.00975],
      ["buttonEastPush", -0.0538, 0.0392, 0.00975],
      ["dPadUpPush", 0.045, 0.0392, 0.01701],
      ["dPadLeftPush", 0.05226, 0.0392, 0.00975],
    ] as const)
      assertTriple(site("pad", name, pressed).at, [x, y, z], name);
    assertTriple(site("pad", "buttonSouthPush").at, [-0.045, 0.0392, 0.00095], "south at rest");
  }));

test("tilts one gamepad stick two ways and leaves the other one", () =>
  readObjects({ pad: AutoMovieArchetypeGamepad.part() }, ({ site }) => {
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
  readObjects({ pad: AutoMovieArchetypeGamepad.part() }, ({ site }) => {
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
  readObjects({ pad: AutoMovieArchetypeGamepad.part() }, ({ site }) => {
    // Each runs 5.6 mm aside over 84 mm.
    const length: number = Math.hypot(0.0056, 0.084);
    for (const [name, sign] of [["leftGrip", 1], ["rightGrip", -1]] as const) {
      const { at, out, along } = site("pad", name);
      assertTriple(at, [sign * 0.0532, 0.019, -0.0555], `${name} place`);
      assertTriple(out, [0, 1, 0], `${name} way`);
      assertTriple(along, [(sign * 0.0056) / length, 0, -0.084 / length], `${name} axis`);
    }
  }));

test.each([[0.15, 0.85], [0.16, 0.85], [0.16, 0.95]] as const)(
  "spreads the grips across %d m with root share %d",
  (width, handleRoot) => {
    const pad = AutoMovieArchetypeGamepad.part({ width, build: { handleRoot } });
    const end = (width - 0.038) / 2;
    const root = end * handleRoot;
    const length = Math.hypot(end - root, 0.084);
    readObjects({ pad }, ({ site }) => {
      for (const [name, sign] of [["leftGrip", 1], ["rightGrip", -1]] as const) {
        const grip = site("pad", name);
        assertTriple(grip.at, [sign * (end + root) / 2, 0.019, -0.0555], name);
        assertTriple(grip.along, [sign * (end - root) / length, 0, -0.084 / length], name);
        assertTriple(grip.out, [0, 1, 0], name);
      }
    });
  },
);

test("the stick, keys and trigger use independent strokes on a deeper controller", () => {
  const pad = AutoMovieArchetypeGamepad.part({
    bodyDepth: 0.075, bodyHeight: 0.04, stickSpread: 0.07, stickHeight: 0.016, stickTilt: 15,
    buttonDiameter: 0.01, buttonTravel: 0.003, triggerTravel: 25, triggerWidth: 0.022,
    triggerLength: 0.02, triggerHeight: 0.014, build: { buttonSpread: 1.2, triggerRoot: 0.4 },
  });
  readObjects({ pad }, ({ site }) => {
    for (const angle of [-15, 0, 7.5, 15]) {
      const rad = angle * Math.PI / 180;
      const state = { leftStickPitch: angle };
      assertTriple(site("pad", "leftStick", state).at,
        [0.035, 0.04 + 0.02 * Math.cos(rad), -0.015 + 0.02 * Math.sin(rad)], "pitch");
      assertTriple(site("pad", "rightStick", state).at, [-0.035, 0.06, -0.015], "other stick");
    }
    for (const buttonSouth of [0, 0.0015, 0.003]) {
      assertTriple(site("pad", "buttonSouthPush", { buttonSouth }).at,
        [-0.045, 0.0448 - buttonSouth, -0.00075], "south");
      assertTriple(site("pad", "buttonNorthPush", { buttonSouth }).at, [-0.045, 0.0448, 0.02325], "north");
    }
    for (const leftTrigger of [0, 12.5, 25]) {
      const a = leftTrigger * Math.PI / 180;
      assertTriple(site("pad", "leftTriggerFace", { leftTrigger }).at, [
        0.053, 0.024 + 0.0054 * Math.cos(a) - 0.012 * Math.sin(a),
        0.03 + 0.0054 * Math.sin(a) + 0.012 * Math.cos(a),
      ], "trigger rotates round the altered hinge");
    }
  });
  readPart(pad, (held) => held.refuses(
    { leftStickPitch: -16 }, { leftStickRoll: 16 }, { buttonSouth: 0.0031 }, { leftTrigger: 26 },
  ));
});
