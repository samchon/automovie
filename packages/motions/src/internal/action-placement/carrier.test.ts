import type {
  IAutoMovieIntent,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { carrier } from "./carrier";

describe("carrier", (): void => {
  const intent: IAutoMovieIntent = { subject: "ana", capability: "wave" };

  test("finds the action the body performs as the layered one starts", (): void => {
    // The selector only forwards the segment, so identity is the contract.
    const walking: IAutoMovieMotionHumanSegment = {
      name: "walk",
    } as IAutoMovieMotionHumanSegment;
    const asked: number[] = [];
    const found: ReturnType<typeof carrier> = carrier(
      (time: number): IAutoMovieMotionHumanSegment => {
        asked.push(time);
        return walking;
      },
      intent,
      1.5,
    );
    assert.equal(requireMotionValue(found), walking);
    assert.deepEqual(asked, [1.5]);
  });

  test("refuses a layered action with nothing under it as a base", (): void => {
    const found: ReturnType<typeof carrier> = carrier(
      (): undefined => undefined,
      intent,
      1.25,
    );
    const error: IAutoMovieMotionError = readMotionFinding(found);
    assert.equal(found.value, null);
    assert.equal(error.kind, "base");
    assert.equal(error.axis, "over");
    assert.equal(error.value, "wave");
    assert.equal(error.location?.filmTime, 1.25);
    assert.equal(
      error.reason,
      "wave is performed over an action, and ana performs none at 1.25 s",
    );
  });
});
