import { nclose } from "@automovie/config";
import type {
  AutoMovieArkitChannel,
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareBlendChannels } from "./prepareBlendChannels";

function expression(blendshapes: IAutoMovieExpression["blendshapes"]): IAutoMovieExpression {
  return { preset: "happy", intensity: 1, blendshapes };
}

describe("prepareBlendChannels", () => {
  test("binds each entry once and keeps the order of overlapping and repeated channels", () => {
    let reads: number = 0;
    function entry(
      channel: AutoMovieArkitChannel,
      weight: number,
    ): IAutoMovieBlendshapeChannel {
      return {
        get channel(): AutoMovieArkitChannel {
          ++reads;
          return channel;
        },
        weight,
      };
    }
    const near: IAutoMovieExpression = expression([
      entry("jawOpen", 0.25),
      entry("eyeBlinkLeft", 1),
      entry("jawOpen", 0.5),
    ]);
    const far: IAutoMovieExpression = expression([
      entry("mouthSmileLeft", 0.5),
      entry("jawOpen", 0.125),
      entry("jawOpen", 0.125),
    ]);
    const blend: ReturnType<typeof prepareBlendChannels> =
      prepareBlendChannels(near, far);
    assert.equal(reads, 6);
    for (const [u, jaw, blink, smile] of [
      [1, 0.25, 0, 0.5],
      [0, 0.5, 1, 0],
      [0.5, 0.375, 0.5, 0.25],
      [1, 0.25, 0, 0.5],
    ] as const) {
      const result: IAutoMovieBlendshapeChannel[] = blend(u)!;
      assert.deepEqual(result.map(({ channel }) => channel), [
        "jawOpen",
        "eyeBlinkLeft",
        "mouthSmileLeft",
      ]);
      assert.ok(nclose(result[0]!.weight, jaw, 1e-15));
      assert.ok(nclose(result[1]!.weight, blink, 1e-15));
      assert.ok(nclose(result[2]!.weight, smile, 1e-15));
    }
    assert.equal(reads, 6);
  });

  test("blends each channel in first-seen order, an unlisted side at 0", () => {
    const blend = prepareBlendChannels(
      expression([
        { channel: "jawOpen", weight: 0.2 },
        { channel: "jawOpen", weight: 0.8 },
        { channel: "eyeBlinkLeft", weight: 1 },
      ]),
      expression([{ channel: "mouthSmileLeft", weight: 0.4 }, { channel: "jawOpen", weight: 0 }]),
    );
    // The near side's last weight resolves a repeated channel.
    assert.deepEqual(blend(0.5), [
      { channel: "jawOpen", weight: 0.4 },
      { channel: "eyeBlinkLeft", weight: 0.5 },
      { channel: "mouthSmileLeft", weight: 0.2 },
    ]);
  });

  test("leaves the channels unset when neither side lists any", () => {
    assert.equal(prepareBlendChannels(expression(null), expression(null))(0.5), null);
    assert.deepEqual(prepareBlendChannels(expression(null), expression([]))(0.5), []);
  });
});
