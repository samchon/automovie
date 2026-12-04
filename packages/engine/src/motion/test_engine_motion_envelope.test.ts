import { AutoMovieEngineEnvelope } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

export function test_engine_motion_envelope(): void {
  const line = AutoMovieEngineEnvelope.prepareLerp(2, 6);
  const smallEnd = AutoMovieEngineEnvelope.prepareLerp(-1e16, 1);
  assert.ok(
    smallEnd(1) === 1 && line(0) === 2 && line(0.25) === 3 && line(1.5) === 8,
    "linear interpolation reaches both endpoints and extrapolates",
  );
  const smooth = AutoMovieEngineEnvelope.prepareSmooth();
  const smoother = AutoMovieEngineEnvelope.prepareSmoother();
  const out = AutoMovieEngineEnvelope.prepareOut();
  assert.ok(
    [smooth, smoother, out].every((read) => read(-1) === 0 && read(2) === 1) &&
    smooth(0.25) === 5 / 32 &&
    smoother(0.25) === 53 / 512 &&
    out(0.25) === 37 / 64,
    "easings clamp their input and retain their respective polynomials",
  );

  const ramp = AutoMovieEngineEnvelope.prepareRamp(2, 4);
  const step = AutoMovieEngineEnvelope.prepareRamp(2, 2);
  const plateau = AutoMovieEngineEnvelope.preparePlateau(2, 4, 5, 7);
  const collapsed = AutoMovieEngineEnvelope.preparePlateau(2, 2, 4, 4);
  const pulse = AutoMovieEngineEnvelope.preparePulse(2, 4, 6);
  assert.ok(
    ramp(1) === 0 &&
    ramp(2) === 0 &&
    ramp(3) === 0.5 &&
    ramp(4) === 1 &&
    step(1.99) === 0 &&
    step(2) === 1 &&
    plateau(6) === 0.5 &&
    plateau(2) === 0 &&
    plateau(3) === 0.5 &&
    plateau(4) === 1 &&
    plateau(5) === 1 &&
    plateau(7) === 0 &&
    collapsed(2) === 1 &&
    collapsed(4) === 0 &&
    pulse(5.5) === 5 / 32 &&
    pulse(4) === 1 &&
    pulse(2.5) === 5 / 32 &&
    pulse(6) === 0,
    "windows hold, rise and release on their own seconds",
  );

  const arc = AutoMovieEngineEnvelope.prepareAngle(
    (3 * Math.PI) / 4,
    (-3 * Math.PI) / 4,
  );
  const positive = AutoMovieEngineEnvelope.prepareAngle(0, Math.PI);
  const negative = AutoMovieEngineEnvelope.prepareAngle(0, -Math.PI);
  assert.ok(
    nclose(arc(0.5), Math.PI, 1e-15) &&
    nclose(arc(1), (5 * Math.PI) / 4, 1e-15) &&
    positive(0.5) === Math.PI / 2 &&
    negative(0.5) === -Math.PI / 2,
    "angular interpolation crosses π continuously and keeps the half-turn sign",
  );
}
