import type { IAutoMovieMotionHumanSignature } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createHumanSignatureReader } from "./createHumanSignatureReader";

describe("createHumanSignatureReader", async () => {
  const body = await humanFixtureBody("m-average");

  test("reads a subject's motion on its body at its yaw", () => {
    const motion: IAutoMovieMotionHumanSignature.IMotion = {
      end: 1,
      bones: () => () => [],
    };
    const reader = createHumanSignatureReader(motion, "ana", body, 90);
    assert.deepEqual(reader, { motion, subject: "ana", body, yaw: 90 });
    assert.equal(reader.motion, motion);
    assert.equal(reader.body, body);
  });
});
