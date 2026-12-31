import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeProductionGear } from "./AutoMovieArchetypeProductionGear";

// The bolt of 8.4 mm stands half out of the slate's side and 1.2 mm out of each face. The pole's
// microphone reaches to 0.85 m. The rig's feet stand 450 mm out, its handle ends 500 mm behind.
// The flat sectors of the rounds leave at most 0.4 mm of the microphone.
test.each([
  ["clapperboard", 0.35, [0.2842, 0.29, 0.0104], 1e-4],
  ["boomPole", 1.1, [1.45, 0.05, 0.05], 4e-4],
  ["tripodCameraRig", 7, [0.8004, 1.578, 0.9659], 2e-3],
] as const)("lays the production gear %s and moves it to every limit", (kind, kg, size, tolerance) =>
  assertObjectPart(AutoMovieArchetypeProductionGear.part({ kind }), { kg, size, tolerance }));

test("claps the upper stick of the production gear's slate and leaves the slate", () =>
  readObjects({ slate: AutoMovieArchetypeProductionGear.part({ kind: "clapperboard" }) }, ({ site }) => {
    // The bolt stands at the end of the seam between the sticks, 255 mm high.
    assertTriple(site("slate", "stickGrip").at, [0.098, 0.286, 0], "stick shut");
    const open = { hinge: 60 };
    const [sine, cosine] = [Math.sin(Math.PI / 3), Math.cos(Math.PI / 3)];
    assertTriple(
      site("slate", "stickGrip", open).at,
      [-0.14 + 0.238 * cosine - 0.031 * sine, 0.255 + 0.238 * sine + 0.031 * cosine, 0],
      "stick open",
    );
    const edge = site("slate", "slateGrip", open);
    assertTriple(edge.at, [-0.136, 0.11, 0], "slate stays");
    assertTriple(edge.out, [-1, 0, 0], "its edge looks aside");
  }));

test("draws the microphone of the production gear's pole out of the hands", () =>
  readObjects({ pole: AutoMovieArchetypeProductionGear.part({ kind: "boomPole" }) }, ({ site }) => {
    const drawn = { extension: 0.9 };
    assertTriple(site("pole", "micCapsule").at, [0.85, 0.025, 0], "microphone in");
    const capsule = site("pole", "micCapsule", drawn);
    assertTriple(capsule.at, [1.75, 0.025, 0], "microphone out");
    assertTriple(capsule.out, [1, 0, 0], "it looks along the pole");
    assertTriple(site("pole", "lowerGrip", drawn).at, [-0.51, 0.025, 0], "lower hand");
    assertTriple(site("pole", "upperGrip", drawn).at, [0.21, 0.025, 0], "upper hand");
  }));

test("pans, tilts and focuses the production gear's camera one apart from another", () =>
  readObjects({ rig: AutoMovieArchetypeProductionGear.part({ kind: "tripodCameraRig" }) }, ({ site }) => {
    const eye = site("rig", "viewfinder");
    assertTriple(eye.at, [-0.056, 1.554, -0.18], "viewfinder");
    assertTriple(eye.out, [0, 0, -1], "it looks to the operator");
    const panned = site("rig", "viewfinder", { pan: 90 });
    assertTriple(panned.at, [-0.18, 1.554, 0.056], "viewfinder panned");
    assertTriple(panned.out, [-1, 0, 0], "it goes round with the camera");
    // The drum's middle is 1.322 m high, and the lens goes down.
    const [sine, cosine] = [Math.sin(Math.PI / 6), Math.cos(Math.PI / 6)];
    assertTriple(
      site("rig", "viewfinder", { tilt: 30 }).at,
      [-0.056, 1.322 + 0.232 * cosine + 0.18 * sine, 0.232 * sine - 0.18 * cosine],
      "viewfinder tilted",
    );
    const turned = { focusRing: 90 };
    assertTriple(site("rig", "focusGrip").out, [0, -1, 0], "focus hand below");
    assertTriple(site("rig", "focusGrip", turned).out, [1, 0, 0], "focus hand turned");
    assertTriple(site("rig", "viewfinder", turned).at, eye.at, "camera stays");
    // The handle falls 120 mm on its 350 mm, a way of 370 mm.
    const handle = site("rig", "panGrip");
    assertTriple(handle.at, [0.065, 1.26368, -0.43385], "handle");
    assertTriple(handle.along, [0, 12 / 37, 35 / 37], "it runs up to the camera");
    assertTriple(handle.out, [0, 35 / 37, -12 / 37], "the palm comes from above");
    const moved = site("rig", "panGrip", { pan: 90, tilt: 30 });
    assertTriple(moved.at, [
      -0.05832 * sine - 0.43385 * cosine,
      1.322 - 0.05832 * cosine + 0.43385 * sine,
      -0.065,
    ], "the handle follows the drum about the panned axis");
    assertTriple(moved.along, [
      (12 * sine + 35 * cosine) / 37, (12 * cosine - 35 * sine) / 37, 0,
    ], "sleeve axis under pan and tilt");
  }));

test("folds each leg of the production gear's tripod until it hangs straight", () =>
  readObjects({ rig: AutoMovieArchetypeProductionGear.part({ kind: "tripodCameraRig" }) }, ({ site }) => {
    // The pivot is 1.235 m high and 30 mm out. The foot's middle is 10.5 mm high, 450 mm out.
    const [out, down] = [0.42, 1.2245];
    const degrees = 18.9;
    assert.ok(degrees < (Math.atan(out / down) * 180) / Math.PI, "it still slants");
    const angle: number = (degrees * Math.PI) / 180;
    assertTriple(
      site("rig", "foot0", { legFold0: degrees }).at,
      [
        0,
        1.235 - (down + 0.0105) * Math.cos(angle) - out * Math.sin(angle),
        0.03 + out * Math.cos(angle) - (down + 0.0105) * Math.sin(angle),
      ],
      "folded foot",
    );
    assertTriple(
      site("rig", "foot1", { legFold0: degrees, legSection2: 0.1 }).at,
      [0.45 * Math.sin((2 * Math.PI) / 3), 0, -0.225],
      "the next foot stays",
    );
    assert.throws(() => site("rig", "foot0", { legFold0: 19 }), "a leg folds past its pivot");
  }));
