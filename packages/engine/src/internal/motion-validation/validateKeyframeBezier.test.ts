import type { IAutoMovieKeyframe } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateKeyframeBezier } from "./validateKeyframeBezier";

function check(
  easing: IAutoMovieKeyframe["easing"],
  bezier: IAutoMovieKeyframe["bezier"],
) {
  const collector = new AutoMovieEngineViolationCollector();
  validateKeyframeBezier(
    {
      time: 0,
      pose: {
        skeleton: "s",
        root: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        joints: [],
      },
      expression: null,
      easing,
      bezier,
    },
    "$k",
    collector,
  );
  return collector.items.map((v) => [v.kind, v.path]);
}

describe("validateKeyframeBezier", (): void => {
  test("controls belong only to cubicBezier easing", (): void => {
    assert.deepEqual(check("linear", null), []);
    assert.deepEqual(check("linear", [0, 0, 1, 1]), [["type", "$k.bezier"]]);
    assert.deepEqual(check("cubicBezier", null), [["type", "$k.bezier"]]);
  });

  test("x controls are held to the CSS [0, 1] domain while y may overshoot", (): void => {
    assert.deepEqual(check("cubicBezier", [0, -2, 1, 3]), []);
    assert.deepEqual(check("cubicBezier", [-0.01, 0, 1, 1]), [["range", "$k.bezier"]]);
    assert.deepEqual(check("cubicBezier", [0, 0, 1.01, 1]), [["range", "$k.bezier"]]);
  });
});
