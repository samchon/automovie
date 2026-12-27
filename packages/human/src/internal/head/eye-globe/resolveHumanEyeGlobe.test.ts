import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_EYE_GLOBE_MEAN } from "./HUMAN_EYE_GLOBE_MEAN";
import { humanEyeGlobeDerive } from "./humanEyeGlobeDerive";
import { resolveHumanEyeGlobe } from "./resolveHumanEyeGlobe";

test("a measured eyeball keeps its measures and takes the means in its size for the others", (): void => {
  assert.deepEqual(resolveHumanEyeGlobe(), HUMAN_EYE_GLOBE_MEAN);
  const { axialLength, cornealRadius, limbusRadius, radial }: typeof HUMAN_EYE_GLOBE_MEAN = HUMAN_EYE_GLOBE_MEAN;
  const drawn: ReturnType<typeof resolveHumanEyeGlobe> = resolveHumanEyeGlobe({ diameter: 26, pupilDiameter: 7 });
  assert.equal(drawn.radial, 13);
  assert.equal(drawn.pupilRadius, 3.5);
  assert.ok(Math.abs(drawn.axialLength / axialLength - 13 / radial) < 1e-12);
  assert.ok(Math.abs(drawn.cornealRadius / cornealRadius - 13 / radial) < 1e-12);
  assert.ok(Math.abs(drawn.limbusRadius / limbusRadius - 13 / radial) < 1e-12);
});

test("the iris and the cornea of an infant fit its eyeball of 17 mm", (): void => {
  const infant: ReturnType<typeof resolveHumanEyeGlobe> = resolveHumanEyeGlobe({ diameter: 17 });
  const { apex, axial, limbus } = humanEyeGlobeDerive(infant);
  const adult: ReturnType<typeof humanEyeGlobeDerive> = humanEyeGlobeDerive(HUMAN_EYE_GLOBE_MEAN);
  const size: number = 8.5 / HUMAN_EYE_GLOBE_MEAN.radial;
  assert.ok(infant.pupilRadius < infant.limbusRadius && infant.limbusRadius < infant.cornealRadius);
  for (const [drawn, grown] of [[apex, adult.apex], [axial, adult.axial], [limbus, adult.limbus]])
    assert.ok(Math.abs(drawn! - size * grown!) < 1e-9);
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

test("the 5-12-13 corneal cap takes one millimetre of the axial length", (): void => {
  const measures = { diameter: 24, irisDiameter: 10, pupilDiameter: 4, cornealRadius: 13 };
  for (const axialLength of [0.5, 1])
    assert.throws(() => resolveHumanEyeGlobe({ ...measures, axialLength }), RangeError);
  const globe = resolveHumanEyeGlobe({ ...measures, axialLength: 2 });
  const { axial, limbus, apex } = humanEyeGlobeDerive(globe);
  assert.ok(axial > 0 && axial > limbus && limbus > 0);
  assert.ok(Math.abs(apex - limbus - 1) < 1e-12);
  assert.ok(Math.abs(axial + apex - 2) < 1e-12);
  assert.throws(() => humanEyeGlobeDerive({ ...globe, axialLength: 1 }), RangeError);
});
