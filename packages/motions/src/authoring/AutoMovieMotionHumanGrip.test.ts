import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { AutoMovieMotionHumanGrip, AutoMovieMotionHumanPhases } from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("AutoMovieMotionHumanGrip.on", () => {
  test("lays a palm beside a body site's point when an offset is given", async () => {
    // The right palm lays on the abdomen, a broad region, once on its own
    // point and once 3 cm across its tangent plane: both seat. A narrow limb
    // has no room for such an offset, so the test does not use one.
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "reach", length: 1, fixed: true },
        { name: "contact", length: 1, fixed: true },
        { name: "release", length: 1, fixed: true },
      ],
    });
    const options = {
      phases,
      target: { type: "site", site: "abdomen" },
      side: "right",
      time: "contact",
      release: "release",
    } as const;
    let plain: unknown;
    try {
      plain = AutoMovieMotionHumanGrip.on(context, options).contacts.length;
    } catch (error) {
      plain = String(error);
    }
    let beside: unknown;
    try {
      beside = AutoMovieMotionHumanGrip.on(context, {
        ...options,
        offset: { type: "offset", up: 0, out: 0.03 },
      }).contacts.length;
    } catch (error) {
      beside = String(error);
    }
    assert.deepEqual({ plain, beside }, { plain: 1, beside: 1 });
  });
});
