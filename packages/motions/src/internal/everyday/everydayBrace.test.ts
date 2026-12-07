import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanBrace } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

import { BRACE_SECONDS } from "./BRACE_SECONDS";
import { everydayBrace } from "./everydayBrace";

describe("everydayBrace", () => {
  test("braces for the authored hold, BRACE_SECONDS when absent", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const [params, hold] of [
      [{}, BRACE_SECONDS],
      [{ hold: 3 }, 3],
    ] as const) {
      const motion = everydayBrace(motionActionContext<IAutoMovieMotionHumanBrace.IParams>(body, params));
      assert.ok(nclose(motion.end, hold), `${motion.end} for ${hold}`);
    }
  });

  test("marks the set instant inside the brace", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const motion = everydayBrace(motionActionContext<IAutoMovieMotionHumanBrace.IParams>(body, {}));
    const set = motion.events.find(({ name }) => name === "set");
    assert.ok(set !== undefined && 0 < set.time && set.time < motion.end);
  });
});
