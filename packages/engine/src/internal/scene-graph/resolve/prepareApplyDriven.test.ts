import type {
  IAutoMovieChannel,
  IAutoMovieDrivenDriver,
  IAutoMovieSampledChannel,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareApplyDriven } from "./prepareApplyDriven";

const source: IAutoMovieChannel = {
  kind: "pointer",
  pointer: "/input",
  valueType: "scalar",
};
const output: IAutoMovieChannel = {
  kind: "pointer",
  pointer: "/output",
  valueType: "scalar",
};
const driver: IAutoMovieDrivenDriver = {
  type: "driven",
  source,
  output,
  inRange: { from: 4, to: 0 },
  outRange: { from: 8, to: 0 },
  clamp: true,
};

function sampledInput(value?: number[]): Map<string, IAutoMovieSampledChannel> {
  return value === undefined
    ? new Map()
    : new Map([["ptr:/input", { channel: source, value }]]);
}

describe("prepared driven driver", () => {
  test("clamps a descending remap across repeated out-of-order reads", () => {
    const apply = prepareApplyDriven(driver);
    for (const [value, expected] of [
      [6, 8],
      [1, 2],
      [3, 6],
      [-2, 0],
      [undefined, 8],
      [1, 2],
    ] as const) {
      const sampled = sampledInput(value === undefined ? undefined : [value]);
      apply(sampled);
      assert.deepEqual(sampled.get("ptr:/output"), {
        channel: output,
        value: [expected],
      });
      assert.deepEqual(
        sampled.get("ptr:/input")?.value,
        value === undefined ? undefined : [value],
      );
    }
  });

  test("extrapolates and treats equal source endpoints as constant", () => {
    const sample = sampledInput([6]);
    prepareApplyDriven({
      ...driver,
      clamp: undefined,
      inRange: { from: 0, to: 2 },
      outRange: { from: 1, to: 5 },
    })(sample);
    assert.deepEqual(sample.get("ptr:/output")?.value, [13]);

    prepareApplyDriven({
      ...driver,
      inRange: { from: 4, to: 4 },
      outRange: { from: 3, to: 9 },
    })(sample);
    assert.deepEqual(sample.get("ptr:/output")?.value, [3]);
  });

  test("uses the curve and holds its endpoints", () => {
    const apply = prepareApplyDriven({
      ...driver,
      curve: {
        points: [
          { source: 2, output: 8 },
          { source: 4, output: 4 },
          { source: 8, output: 12 },
        ],
      },
    });
    for (const [value, expected] of [
      [9, 12],
      [5, 6],
      [0, 8],
      [4, 4],
      [undefined, 8],
      [3, 6],
    ] as const) {
      const sampled = sampledInput(value === undefined ? undefined : [value]);
      apply(sampled);
      assert.deepEqual(sampled.get("ptr:/output")?.value, [expected]);
    }
  });

  test("creates an unsampled scalar morph and updates its record", () => {
    const weights: IAutoMovieChannel = {
      kind: "node",
      node: "face",
      path: "weights",
    };
    const apply = prepareApplyDriven({ ...driver, output: weights });
    const sampled = sampledInput([1]);
    apply(sampled);
    const written = sampled.get("node:face:weights")!;
    assert.deepEqual(written, { channel: weights, value: [2] });

    sampled.set("ptr:/input", { channel: source, value: [3] });
    apply(sampled);
    assert.equal(sampled.get("node:face:weights"), written);
    assert.deepEqual(written.value, [6]);
  });

  test("rejects non-scalar outputs and leaves sampled weights intact", () => {
    const vector: IAutoMovieChannel = {
      kind: "pointer",
      pointer: "/vector",
      valueType: "vec3",
    };
    const translation: IAutoMovieChannel = {
      kind: "node",
      node: "actor",
      path: "translation",
    };
    const weights: IAutoMovieChannel = {
      kind: "node",
      node: "face",
      path: "weights",
    };
    const sampled = sampledInput([1]);
    const morph = { channel: weights, value: [0.25, 0.75] };
    sampled.set("node:face:weights", morph);

    assert.throws(
      () => prepareApplyDriven({ ...driver, output: vector })(sampled),
      /pointer "\/vector" has valueType "vec3"/,
    );
    assert.throws(
      () => prepareApplyDriven({ ...driver, output: translation })(sampled),
      /output must be a scalar channel.*node "actor" translation/,
    );
    assert.throws(
      () => prepareApplyDriven({ ...driver, output: weights })(sampled),
      /weights.*must stay scalar-width.*2 morph targets/,
    );
    assert.deepEqual(sampled.get("node:face:weights"), {
      channel: weights,
      value: [0.25, 0.75],
    });
    assert.equal(sampled.size, 2);
  });

  test("reports invalid source width and invalid mappings before writing", () => {
    const many = sampledInput([2, 3]);
    assert.throws(
      () => prepareApplyDriven(driver)(many),
      /source value must contain exactly 1 entry, but had 2/,
    );
    assert.equal(many.has("ptr:/output"), false);

    const sampled = sampledInput([2]);
    const missingRanges = prepareApplyDriven({ type: "driven", source, output });
    assert.throws(() => missingRanges(sampled), /requires inRange and outRange/);
    const badCurve = prepareApplyDriven({
      ...driver,
      curve: {
        points: [
          { source: 3, output: 2 },
          { source: 1, output: 4 },
        ],
      },
    });
    assert.throws(() => badCurve(sampled), /curve\.points.*strictly increasing/);
    assert.equal(sampled.has("ptr:/output"), false);
  });
});
