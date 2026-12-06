import type {
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanSignatureBones } from "./prepareHumanSignatureBones";

describe("prepareHumanSignatureBones", () => {
  test("binds the motion's bone reader to the reader's subject, once", () => {
    const asked: string[] = [];
    const read = (_t: number): IAutoMovieResolvedBones => [];
    const motion: IAutoMovieMotionHumanSignature.IMotion = {
      end: 2,
      bones: (subject: string) => {
        asked.push(subject);
        return read;
      },
    };
    assert.equal(prepareHumanSignatureBones({ motion, subject: "ana" }), read);
    assert.deepEqual(asked, ["ana"]);
  });
});
