import type { IAutoMovieExpression } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareBlendChannels } from "./prepareBlendChannels";

function expression(blendshapes: IAutoMovieExpression["blendshapes"]): IAutoMovieExpression {
  return { preset: "happy", intensity: 1, blendshapes };
}

describe("prepareBlendChannels", () => {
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
