import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCubicBezierEasing } from "../motion-sampling/prepareCubicBezierEasing";
import { prepareEase } from "../motion-sampling/prepareEase";
import { prepareGaitPhaseEase } from "./prepareGaitPhaseEase";

const RATIOS = [0, 0.2, 0.5, 0.9, 1];

describe("prepareGaitPhaseEase", () => {
  test("eases by the Bézier only when the curve names one and points are given", () => {
    const points = { x1: 0.1, y1: 0.8, x2: 0.3, y2: 1 };
    const bezier = prepareCubicBezierEasing([0.1, 0.8, 0.3, 1]);
    const ease = prepareGaitPhaseEase("cubicBezier", points);
    for (const u of RATIOS) assert.equal(ease(u), bezier(u));
  });

  test("falls back to the named curve, linear when none is given", () => {
    const easeIn = prepareEase("easeIn");
    const named = prepareGaitPhaseEase("easeIn", { x1: 0.1, y1: 0.8, x2: 0.3, y2: 1 });
    const linear = prepareGaitPhaseEase(undefined, null);
    for (const u of RATIOS) {
      assert.equal(named(u), easeIn(u));
      assert.equal(linear(u), u);
    }
  });
});
