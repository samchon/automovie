import type { IAutoMovieGaitLimb } from "@automovie/interface";

import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareGaitLimbFlexion } from "./prepareGaitLimbFlexion";

const LIMB: IAutoMovieGaitLimb = { bone: "leftUpperLeg", phase: 0, duty: 0.6, amplitude: 20 };

describe("prepareGaitLimbFlexion", () => {
  test("sweeps stance from +amplitude to -amplitude and swings back, linearly by default", () => {
    // A 2 s cycle: stance spans 1.2 s, swing 0.8 s.
    const angle = prepareGaitLimbFlexion(LIMB, 2);
    assert.equal(angle(0), 20);
    assert.ok(nclose(angle(0.6), 0, 1e-12));
    assert.ok(nclose(angle(1.2), -20, 1e-12));
    assert.ok(nclose(angle(1.6), 0, 1e-12));
    assert.ok(nclose(angle(2), 20, 1e-12));
  });

  test("offsets the cycle by phase and shifts both halves by neutral", () => {
    const shifted = prepareGaitLimbFlexion({ ...LIMB, phase: 0.3, neutral: 5 }, 2);
    const plain = prepareGaitLimbFlexion(LIMB, 2);
    for (const t of [0, 0.4, 1.1, 1.9]) assert.ok(nclose(shifted(t), plain(t + 0.6) + 5, 1e-12), `${t}`);
  });

  test("shapes each half by its easing", () => {
    const eased = prepareGaitLimbFlexion({ ...LIMB, stanceEasing: "easeIn", swingEasing: "step" }, 2);
    // Halfway through stance, easeIn has covered a quarter of the sweep.
    assert.ok(nclose(eased(0.6), 20 * (1 - 2 * 0.25), 1e-12));
    // A step swing holds -amplitude until the cycle wraps.
    assert.equal(eased(1.9), -20);
  });

  test("refuses a nonpositive period and a duty outside (0, 1)", () => {
    assert.throws(() => prepareGaitLimbFlexion(LIMB, 0), /gait period must be positive/);
    assert.throws(() => prepareGaitLimbFlexion({ ...LIMB, duty: 0 }, 1), /duty must be in \(0, 1\)/);
    assert.throws(() => prepareGaitLimbFlexion({ ...LIMB, duty: 1 }, 1), /duty must be in \(0, 1\)/);
  });
});
