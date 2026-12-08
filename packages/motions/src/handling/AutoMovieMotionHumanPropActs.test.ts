import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPushPull,
} from "@automovie/interface";

import { AutoMovieMotionHumanPropActs, AutoMovieMotionHumanRefusal } from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("AutoMovieMotionHumanPropActs.pushPull", () => {
  test("refuses each haul that waits on its command, naming its axis", async () => {
    const performer: IAutoMovieMotionHumanBody =
      await humanFixtureBody("m-average");
    const cases: [IAutoMovieMotionHumanPushPull.IParams, string][] = [
      [{ prop: "crate", way: "drag", to: { x: 0, y: 0, z: 2 } }, "way"],
      [{ prop: "crate", way: "push", moves: false, duration: 2 }, "moves"],
      [{ prop: "crate", way: "push" }, "to"],
    ];
    for (const [params, axis] of cases)
      assert.throws(
        () =>
          AutoMovieMotionHumanPropActs.pushPull(
            motionActionContext<IAutoMovieMotionHumanPushPull.IParams>(
              performer,
              params,
            ),
          ),
        (error: unknown) =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === axis,
      );
  });
});
