import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAuthoredHumanPhaseSequence } from "../phase-clock/prepareAuthoredHumanPhaseSequence";
import { readFallClock } from "./readFallClock";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("readFallClock", () => {
  test("returns the interval when the named end falls after start and refuses non-advancing clocks", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const phases = prepareAuthoredHumanPhaseSequence(motionActionContext(body, {}), {
      phases: [
        { name: "open", length: 0.4, fixed: true, event: false },
        { name: "land", length: 0.6, fixed: true },
      ],
    });
    assert.deepEqual(readFallClock({ phases, end: "end" }, 0.2), {
      start: 0.2,
      end: 1.0,
    });
    assert.throws(
      () => readFallClock({ phases, end: "land" }, 0.4),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "end",
    );
    assert.throws(
      () => readFallClock({ phases, end: "land" }, 0.6),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "end",
    );
  });
});
