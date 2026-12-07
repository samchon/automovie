import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";


import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { prepareDrivenHumanObject } from "./prepareDrivenHumanObject";

describe("prepareDrivenHumanObject", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("returns undefined for rigid props or unset travel instants, and poses articulated props when driven", () => {
    const rigid: IAutoMovieMotionHumanProp = {
      subject: "rock",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
    };
    const hinged: IAutoMovieMotionHumanProp = {
      subject: "gate",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
      articulate: (state) => ({
        affordances: [
          {
            id: "latch",
            kind: "handle",
            frame: {
              translation: { x: state.yaw ?? 0, y: 0, z: 0 },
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
      props: [hinged],
      composition: { type: "parallel", parts: [] },
    });
    self.props[0]!.travel = (t) => (t < 2 ? undefined : { yaw: 45 });

    assert.equal(prepareDrivenHumanObject(self, rigid)(1.0), undefined);
    const readDriven = prepareDrivenHumanObject(self, hinged);
    assert.equal(readDriven(1.0), undefined);
    assert.equal(readDriven(2.5)?.affordances[0]!.frame.translation.x, 45);
  });
});
