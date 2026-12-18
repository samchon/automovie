import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { gripWidth } from "./gripWidth";

describe("gripWidth", async () => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
  );
  const free: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: { x: 0, y: 1, z: 0.5 },
      rotation: AutoMovieCoreQuaternion.identity(),
    },
  };

  test("takes a part with no solid across the mechanism that moves it", () => {
    for (const mechanism of ["turn", "slide", "swing", "press"] as const)
      assert.ok(
        requireMotionValue(
          gripWidth(context, { side: "right", target: free, mechanism }),
        ) > 0,
      );
    assert.equal(
      readMotionFinding(gripWidth(context, { side: "right", target: free })).axis,
      "target",
    );
  });

  test("takes a body's site as a grip on a limb, and no site of a stranger", () => {
    assert.ok(
      requireMotionValue(
        gripWidth(context, {
          side: "right",
          target: { type: "site", site: "nape" },
        }),
      ) > 0,
    );
    readMotionFinding(
      gripWidth(context, {
        side: "right",
        target: { type: "site", entity: "absent", site: "nape" },
      }),
    );
  });
});
