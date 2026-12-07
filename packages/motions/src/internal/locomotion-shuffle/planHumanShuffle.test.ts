import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { planHumanShuffle } from "./planHumanShuffle";

describe("planHumanShuffle", () => {
  test("selects the nearer lateral foot first, horizontalizes travel, and computes step span from follow end", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const phases = AutoMovieMotionHumanPhases.sequence(ctx, {
      phases: [
        { name: "lead", length: 0.12, fixed: true, event: false },
        { name: "lift", length: 0.3, fixed: true },
        { name: "land", length: 0.3, fixed: true },
        { name: "followEnd", length: 0.48, fixed: true },
      ],
      names: { land: "followStart" },
    });

    const planned = planHumanShuffle(
      ctx,
      {
        phases,
        start: "lift",
        end: "land",
        travel: { x: 0.25, y: 0.99, z: 0 },
        count: 1,
        follow: { type: "drag", start: "followStart", end: "followEnd" },
      },
      0.03,
    );

    assert.equal(planned.first, "left");
    assert.equal(planned.drag, true);
    assert.equal(planned.travel.y, 0);
    assert.ok(nclose(planned.travel.x, 0.25, 1e-12));
    assert.ok(nclose(planned.span, 0.6 * 1.2 - 0.1 * 1.2, 1e-12));
  });
});
