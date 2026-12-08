import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("AutoMovieMotionHumanVariation.strike", () => {
  test("aims at the region's own point without a manner variation", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    assert.deepEqual(
      AutoMovieMotionHumanVariation.strike(context, {
        key: "punch/1",
        radius: 0.08,
        scatter: 0.01,
      }),
      { up: 0, out: 0 },
    );
  });

  test("spreads each repeat within the region and replays a key", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const draw = (key: string) =>
      AutoMovieMotionHumanVariation.strike(context, {
        key,
        radius: 0.08,
        scatter: 0.01,
        manner: { variation: 1 },
      });
    const offsets = ["punch/1", "punch/2", "punch/3", "punch/4"].map(draw);
    for (const offset of offsets)
      assert.ok(Math.hypot(offset.up, offset.out) <= 0.08 + 1e-12);
    assert.ok(
      new Set(offsets.map((o) => `${o.up},${o.out}`)).size > 1,
      "repeats share one offset",
    );
    assert.deepEqual(draw("punch/2"), offsets[1]);
  });
});
