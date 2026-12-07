import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";


import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { prepareHumanObjectPose } from "./prepareHumanObjectPose";

describe("prepareHumanObjectPose", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("poses an articulated prop from its clock-indexed travel state", () => {
    const cabinet: IAutoMovieMotionHumanProp = {
      subject: "cabinet",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
      articulate: (travel) => ({
        affordances: [
          {
            id: "handle",
            kind: "handle",
            frame: {
              translation: { x: 0, y: 0.8, z: travel.drawer ?? 0 },
              rotation: identity,
              scale: { x: 1, y: 1, z: 1 },
            },
            extent: null,
          },
        ],
        shapes: [],
      }),
    };
    const self = new HumanPerformanceState({
      seed: "unit",
      performers: [],
      props: [cabinet],
      composition: { type: "parallel", parts: [] },
    });
    self.props[0]!.travel = (t) => (t < 1 ? undefined : { drawer: 0.3 });

    const poseAt = prepareHumanObjectPose(self, cabinet);
    assert.equal(poseAt(0).affordances[0]!.frame.translation.z, 0);
    assert.equal(poseAt(1.5).affordances[0]!.frame.translation.z, 0.3);
  });
});
