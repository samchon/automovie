import type {
  AutoMovieViolationKind,
  IAutoMovieViolationAppendRangeSink,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateExpression } from "./validateExpression";

function findings(intensity: number, weights: number[], path?: string): string[][] {
  return validateExpression({
    expression: {
      preset: "neutral",
      intensity,
      blendshapes: weights.map((weight: number) => ({ channel: "jawOpen", weight })),
    },
    ...(path === undefined ? {} : { path }),
  }).items.map(({ kind, path }) => [kind, path]);
}

describe("validateExpression", (): void => {
  test("an in-range intensity with one in-range channel is clean", (): void => {
    assert.deepEqual(findings(0.5, [0.5]), []);
    assert.deepEqual(findings(1, []), []);
  });

  test("intensity, each weight and each repeated channel are reported in order", (): void => {
    assert.deepEqual(findings(1.5, [0.5, 2], "$face"), [
      ["range", "$face.intensity"],
      ["range", "$face.blendshapes[1].weight"],
      ["type", "$face.blendshapes[1].channel"],
    ]);
  });

  test("a supplied sink receives the findings and is returned", (): void => {
    const appended: string[] = [];
    const sink: IAutoMovieViolationAppendRangeSink = {
      push(_kind: AutoMovieViolationKind, path: string): void {
        appended.push(path);
      },
      range(path: string, value: number, min: number, max: number): void {
        if (value < min || value > max) appended.push(path);
      },
    };
    assert.equal(
      validateExpression({ expression: { preset: "neutral", intensity: 2, blendshapes: null }, collector: sink }),
      sink,
    );
    assert.deepEqual(appended, ["$input.intensity"]);
  });
});
