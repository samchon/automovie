import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStretching,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("AutoMovieMotionHumanStretching.stretch", () => {
  let body: Promise<IAutoMovieMotionHumanBody> | undefined;
  function fixture(): Promise<IAutoMovieMotionHumanBody> {
    return (body ??= humanFixtureBody("m-average"));
  }

  async function take(
    params: IAutoMovieMotionHumanStretch.IParams,
  ): Promise<AutoMovieMotionHumanPerformance> {
    const performer: IAutoMovieMotionHumanPerformer = {
      subject: "actor",
      body: await fixture(),
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    };
    return new AutoMovieMotionHumanPerformance({
      seed: "stretch",
      performers: [performer],
      composition: AutoMovieMotionHumanChain.subject("actor").play({
        name: "stretch",
        template: AutoMovieMotionHumanStretching.stretch,
        params,
      }).node,
    });
  }

  test("enters, holds the asked seconds and releases", async () => {
    for (const kind of ["neckSide", "overheadSide"] as const) {
      const played = await take({ kind, hold: 3 });
      const events = played.schedule.entries[0]!.events ?? [];
      const at = (name: string): number =>
        events.find((event) => event.name === name)!.time;
      assert.ok(at("enter") < at("reachEnd"), kind);
      assert.ok(nclose(at("release") - at("reachEnd"), 3, 1e-6), kind);
    }
  });

  test("bends the side within the lean's own joints on a body that leaves a spinal joint free", async () => {
    // The fixture body leaves `upperChest` free. Summing a free joint's range
    // once asked the lean for an infinite angle, which it refused.
    const prepared = AutoMovieMotionHumanStretching.stretch(
      motionActionContext<IAutoMovieMotionHumanStretch.IParams>(await fixture(), {
        kind: "overheadSide",
        depth: "mild",
        hold: 0,
      }),
    );
    assert.ok(Number.isFinite(prepared.end) && prepared.end > 0);
  });

  test("refuses the poses that wait on their own-body contact laws", async () => {
    const performer: IAutoMovieMotionHumanBody = await fixture();
    for (const kind of ["crossBody", "quadriceps", "tree"] as const)
      assert.throws(
        () =>
          AutoMovieMotionHumanStretching.stretch(
            motionActionContext<IAutoMovieMotionHumanStretch.IParams>(
              performer,
              { kind },
            ),
          ),
        (error: unknown) =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "kind",
      );
  });
});
