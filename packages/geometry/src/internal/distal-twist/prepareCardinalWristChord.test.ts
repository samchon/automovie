import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointAxes } from "@automovie/interface";

import { prepareCardinalWristChord } from "./prepareCardinalWristChord";

const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;

const CARDINAL: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

describe("prepareCardinalWristChord", (): void => {
  test("returns zero inside the box and the closed-form squared chord 2(1 - cos Δθ) beyond a limit", (): void => {
    const chord = prepareCardinalWristChord(
      CARDINAL,
      { min: -30, max: 30 },
      { min: -20, max: 20 },
    )!;
    assert.ok(chord !== undefined);

    // Pure 20° flexion lies inside [-30, 30] -> zero chord error.
    assert.equal(chord(prepareAxisAngle(CARDINAL.flexion)(20)), 0);

    // Pure 60° flexion overshoots +30° by Δθ = 30°, whose squared chord is 2(1 - cos 30°) = 2 - √3.
    const overFlex = chord(prepareAxisAngle(CARDINAL.flexion)(60));
    assert.ok(Math.abs(overFlex - (2 - Math.sqrt(3))) <= 1e-12, `overFlex ${overFlex}`);

    // Pure -50° abduction overshoots -20° by Δθ = 30°, giving the same squared chord 2 - √3.
    const overAbd = chord(prepareAxisAngle(CARDINAL.abduction)(-50));
    assert.ok(Math.abs(overAbd - (2 - Math.sqrt(3))) <= 1e-12, `overAbd ${overAbd}`);

    // Degenerate quaternion norm outside [0.5, 2] returns 0 safely.
    assert.equal(chord({ x: 0, y: 0, z: 0, w: 0 }), 0);
  });

  test("returns undefined for non-cardinal axes, explicit rotationOrder, or inverted intervals", (): void => {
    assert.equal(
      prepareCardinalWristChord(
        { ...CARDINAL, rotationOrder: "flexion-abduction-twist" },
        { min: -30, max: 30 },
        { min: -20, max: 20 },
      ),
      undefined,
    );
    assert.equal(
      prepareCardinalWristChord(
        {
          flexion: { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 },
          abduction: { x: -Math.SQRT1_2, y: Math.SQRT1_2, z: 0 },
          twist: { x: 0, y: 0, z: 1 },
        },
        { min: -30, max: 30 },
        { min: -20, max: 20 },
      ),
      undefined,
    );
    assert.equal(
      prepareCardinalWristChord(CARDINAL, { min: 40, max: 10 }, { min: -20, max: 20 }),
      undefined,
    );
  });
});
