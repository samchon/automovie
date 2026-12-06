import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";

import { createHumanPerformanceIndex } from "../action-placement/createHumanPerformanceIndex";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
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
            kind: "point",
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
    const propState: IAutoMovieMotionHumanPerformanceState.IPropState = {
      prop: cabinet,
      grips: [],
      flights: [],
      frame: () => cabinet.frame,
      travel: (t) => (t < 1 ? undefined : { drawer: 0.3 }),
    };
    const index = createHumanPerformanceIndex();
    index.props.set("cabinet", propState);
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

    const poseAt = prepareHumanObjectPose(self, cabinet);
    assert.equal(poseAt(0).affordances[0]!.frame.translation.z, 0);
    assert.equal(poseAt(1.5).affordances[0]!.frame.translation.z, 0.3);
  });
});
