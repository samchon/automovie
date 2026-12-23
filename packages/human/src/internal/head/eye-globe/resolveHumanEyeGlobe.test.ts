import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_EYE_GLOBE_MEAN } from "./HUMAN_EYE_GLOBE_MEAN";
import { humanEyeGlobeDerive } from "./humanEyeGlobeDerive";
import { resolveHumanEyeGlobe } from "./resolveHumanEyeGlobe";

test("a measured eyeball keeps its measures and takes the means for the others", (): void => {
  assert.deepEqual(resolveHumanEyeGlobe(), HUMAN_EYE_GLOBE_MEAN);
  assert.deepEqual(resolveHumanEyeGlobe({ diameter: 26, pupilDiameter: 7 }), {
    ...HUMAN_EYE_GLOBE_MEAN, radial: 13, pupilRadius: 3.5,
  });
});

test("the cornea and the back of the eyeball span its axial length", (): void => {
  for (const axialLength of [21, 23.48, 28]) {
    const { apex, axial, limbus } = humanEyeGlobeDerive(resolveHumanEyeGlobe({ axialLength }));
    assert.ok(Math.abs(apex + axial - axialLength) < 1e-9);
    assert.ok(apex > limbus && limbus > 0);
  }
});

test("an iris wider than its cornea and a pupil wider than its iris are refused", (): void => {
  assert.throws(() => resolveHumanEyeGlobe({ irisDiameter: 14, cornealRadius: 6.5 }), RangeError);
  assert.throws(() => resolveHumanEyeGlobe({ irisDiameter: 7, pupilDiameter: 8 }), RangeError);
});
