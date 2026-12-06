import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { carrier } from "./carrier";

describe("carrier", () => {
  // The carrying segment passes through untouched.
  const walking = { name: "walk" } as unknown as IAutoMovieMotionHumanSegment;
  const intent = { subject: "ana", capability: "wave" };

  test("finds the action the body performs as the layered one starts", () => {
    const asked: number[] = [];
    assert.equal(
      carrier((t: number) => (asked.push(t), walking), intent, 1.5),
      walking,
    );
    assert.deepEqual(asked, [1.5]);
  });

  test("refuses a layered action with nothing under it as a base", () => {
    assert.throws(
      () => carrier(() => undefined, intent, 1.25),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "over" &&
        error.value === "wave" &&
        error.reason ===
          "wave is performed over an action, and ana performs none at 1.25 s",
    );
  });
});
