import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";


import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { prepareHumanObjectState } from "./prepareHumanObjectState";

describe("prepareHumanObjectState", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("returns empty rest state when travel is undefined and forwards active articulation travels otherwise", () => {
    const drawer: IAutoMovieMotionHumanProp = {
      subject: "drawer",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
    };
    const self = new HumanPerformanceState({
      seed: "unit",
      performers: [],
      props: [drawer],
      composition: { type: "parallel", parts: [] },
    });
    self.props[0]!.travel = (t) => (t < 1 ? undefined : { slide: 0.25 * (t - 1) });

    const stateAt = prepareHumanObjectState(self, drawer);
    assert.deepEqual(stateAt(0.5), {});
    assert.deepEqual(stateAt(3.0), { slide: 0.5 });
  });
});
