import type { IAutoMovieMotionProp } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { fixtureEntities } from "../../../../../../tooling/test-runner/src/support/motions/fixtureEntities";
import { announceStroke } from "./announceStroke";

describe("announceStroke", () => {
  test("cues departure at the plan start and arrival at its end, keeping its poses", () => {
    const pose = () => ({ root: fixtureEntities.ORIGIN, links: {}, travels: { leaf: 7 } });
    const source: IAutoMovieMotionProp.ISuccess<"frame" | "leaf"> = {
      success: true,
      plan: {
        entity: fixtureEntities.door(),
        start: 2,
        end: 5.5,
        pose,
        rate: () => null,
        cycles: [],
        instants: [{ name: "kept", time: 3 }],
      },
    };
    const announced = announceStroke(source);
    assert.equal(announced.success, true);
    if (!announced.success) return;
    assert.deepEqual(announced.plan.instants, [
      { name: "depart", time: 2 },
      { name: "arrive", time: 5.5 },
    ]);
    assert.equal(announced.plan.pose, pose);
    assert.equal(announced.plan.end, 5.5);
  });

  test("passes a refusal through unchanged", () => {
    const refused: IAutoMovieMotionProp.IFailure = {
      success: false,
      axis: "tracks",
      value: 110.01,
      feasible: null,
      reason: "past the stop",
      fix: "stop at the limit",
    };
    assert.equal(announceStroke(refused), refused);
  });
});
