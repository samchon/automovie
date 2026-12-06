import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { createHumanPerformanceIndex } from "../action-placement/createHumanPerformanceIndex";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { collectHumanObjectWriters } from "./collectHumanObjectWriters";

describe("collectHumanObjectWriters", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("collects prop tracks and action drives in ascending start order and resolves coupled leaders", () => {
    const prop: IAutoMovieMotionHumanProp = {
      subject: "piano",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
      tracks: [
        {
          articulation: "lid",
          start: 2.0,
          duration: 1.5,
          travel: (dt) => 30 * dt,
        },
        {
          articulation: "pedal",
          start: 0.5,
          duration: 1.0,
          travel: (dt) => 0.04 * dt,
        },
      ],
    };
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
      index: createHumanPerformanceIndex(),
      placements: [],
    };

    const writers = collectHumanObjectWriters(self, prop);
    assert.deepEqual(
      writers.map((w) => [w.articulation, w.start, w.end]),
      [
        ["pedal", 0.5, 1.5],
        ["lid", 2.0, 3.5],
      ],
    );
    assert.ok(nclose(writers[0]!.travel(1.0), 0.02, 1e-12));
    assert.ok(nclose(writers[1]!.travel(3.0), 30, 1e-12));
  });
});
