import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";

import { createHumanPerformanceIndex } from "../action-placement/createHumanPerformanceIndex";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareHumanObjectActiveTravel } from "./prepareHumanObjectActiveTravel";

describe("prepareHumanObjectActiveTravel", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("returns undefined when the prop is unregistered and forwards state.travel when registered", () => {
    const lid: IAutoMovieMotionHumanProp = {
      subject: "lid",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
    };
    const index = createHumanPerformanceIndex();
    const self: IHumanPerformanceState = {
      seed: "unit",
      performers: [],
      props: [],
      composition: { type: "parallel", children: [] },
      people: [],
      propStates: [],
      obstacles: [],
      blasts: [],
      forces: [],
      interactions: [],
      cues: [],
      index,
      placements: [],
    };

    assert.equal(prepareHumanObjectActiveTravel(self, lid)(1.0), undefined);

    const propState: IAutoMovieMotionHumanPerformanceState.IPropState = {
      prop: lid,
      grips: [],
      flights: [],
      frame: () => lid.frame,
      travel: (t) => ({ hinge: 15 * t }),
    };
    self.props.push(propState);
    index.props.set("lid", 0);
    assert.deepEqual(prepareHumanObjectActiveTravel(self, lid)(2.0), { hinge: 30 });
  });
});
