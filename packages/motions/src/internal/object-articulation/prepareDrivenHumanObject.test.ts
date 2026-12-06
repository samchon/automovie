import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";

import { createHumanPerformanceIndex } from "../action-placement/createHumanPerformanceIndex";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareDrivenHumanObject } from "./prepareDrivenHumanObject";

describe("prepareDrivenHumanObject", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("returns undefined for rigid props or unset travel instants, and poses articulated props when driven", () => {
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

    const rigid: IAutoMovieMotionHumanProp = {
      subject: "rock",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
    };
    assert.equal(prepareDrivenHumanObject(self, rigid)(1.0), undefined);

    const hinged: IAutoMovieMotionHumanProp = {
      subject: "gate",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
      articulate: (state) => ({
        affordances: [
          {
            id: "latch",
            kind: "point",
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
    const propState: IAutoMovieMotionHumanPerformanceState.IPropState = {
      prop: hinged,
      grips: [],
      flights: [],
      frame: () => hinged.frame,
      travel: (t) => (t < 2 ? undefined : { yaw: 45 }),
    };
    self.props.push(propState);
    index.props.set("gate", 0);

    const readDriven = prepareDrivenHumanObject(self, hinged);
    assert.equal(readDriven(1.0), undefined);
    assert.equal(readDriven(2.5)?.affordances[0]!.frame.translation.x, 45);
  });
});
