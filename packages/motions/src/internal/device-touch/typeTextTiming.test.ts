import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTypeText,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { typeTextTiming } from "./typeTextTiming";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("typeTextTiming", () => {
  test("produces strictly increasing key press times and adds pauseAfter duration to the named key without shifting earlier keys", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const baseParams: IAutoMovieMotionHumanTypeText.IParams = {
      keyboard: "keyboard",
      text: "abcd",
    };
    const plain = typeTextTiming(
      motionActionContext(body, baseParams, { seed: "type-unit" }),
      4,
    );
    const paused = typeTextTiming(
      motionActionContext(
        body,
        { ...baseParams, pauseAfter: { key: 2, duration: 0.5 } },
        { seed: "type-unit" },
      ),
      4,
    );

    assert.equal(plain.times.length, 4);
    for (let i: number = 1; i < plain.times.length; ++i)
      assert.ok(plain.times[i]! > plain.times[i - 1]!);

    // Keys 1 and 2 start at identical times; keys 3 and 4 and total duration shift by +0.5 s.
    assert.ok(nclose(paused.times[0]!, plain.times[0]!, 1e-12));
    assert.ok(nclose(paused.times[1]!, plain.times[1]!, 1e-12));
    assert.ok(nclose(paused.times[2]! - plain.times[2]!, 0.5, 1e-12));
    assert.ok(nclose(paused.times[3]! - plain.times[3]!, 0.5, 1e-12));
    assert.ok(nclose(paused.duration - plain.duration, 0.5, 1e-12));
  });

  test("refuses out-of-range, non-integer, or negative pauseAfter specifications", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    for (const pauseAfter of [
      { key: 0, duration: 0.2 },
      { key: 4, duration: 0.2 },
      { key: 1.5, duration: 0.2 },
      { key: 2, duration: -0.1 },
    ])
      assert.throws(
        () =>
          typeTextTiming(
            motionActionContext(body, {
              keyboard: "keyboard",
              text: "abcd",
              pauseAfter,
            }),
            4,
          ),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter",
      );
  });
});
