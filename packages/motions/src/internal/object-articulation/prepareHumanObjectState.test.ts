import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";

import { createHumanPerformanceIndex } from "../action-placement/createHumanPerformanceIndex";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareHumanObjectState } from "./prepareHumanObjectState";

describe("prepareHumanObjectState", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("returns empty rest state when travel is undefined and forwards active articulation travels otherwise", () => {
    const drawer: IAutoMovieMotionHumanProp = {
      subject: "drawer",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
    };
    const propState: IAutoMovieMotionHumanPerformanceState.IPropState = {
      prop: drawer,
      grips: [],
      flights: [],
      frame: () => drawer.frame,
      travel: (t) => (t < 1 ? undefined : { slide: 0.25 * (t - 1) }),
    };
    const index = createHumanPerformanceIndex();
    index.props.set("drawer", propState);
    const self: IHumanPerformanceState = {
      seed: "unit",
      performers: [],
      props: [propState],
      composition: { type: "parallel", children: [] },
      people: [],
      propStates: [propState],
      obstacles: [],
      blasts: [],
      forces: [],
      interactions: [],
      cues: [],
      index,
      placements: [],
    };

    const stateAt = prepareHumanObjectState(self, drawer);
    assert.deepEqual(stateAt(0.5), {});
    assert.deepEqual(stateAt(3.0), { slide: 0.5 });
  });
});
