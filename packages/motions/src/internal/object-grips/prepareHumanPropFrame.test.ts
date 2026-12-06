import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { createHumanPerformanceIndex } from "../action-placement/createHumanPerformanceIndex";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareHumanPropFrame } from "./prepareHumanPropFrame";

describe("prepareHumanPropFrame", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const restFrame: IAutoMovieRigidTransform = {
    position: { x: 1, y: 0.4, z: -2 },
    rotation: identity,
  };

  function emptyState(): IHumanPerformanceState {
    return {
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
  }

  test("delegates directly to a self-moving prop's motion function", () => {
    const movingProp: IAutoMovieMotionHumanProp = {
      subject: "cart",
      frame: restFrame,
      points: {},
      motion: (t: number): IAutoMovieRigidTransform => ({
        position: { x: 2 * t, y: 0.5, z: -t },
        rotation: identity,
      }),
    };
    const propState: IAutoMovieMotionHumanPerformanceState.IPropState = {
      prop: movingProp,
      grips: [],
      flights: [],
      frame: () => restFrame,
    };

    const { frame } = prepareHumanPropFrame(emptyState(), propState, [], []);
    assert.ok(vclose(frame(1.5).position, { x: 3, y: 0.5, z: -1.5 }, 1e-12));
  });

  test("transitions from rest frame to held custody, active flight, and frozen release pose", () => {
    const baton: IAutoMovieMotionHumanProp = {
      subject: "baton",
      frame: restFrame,
      points: {},
    };
    const grip: IAutoMovieMotionHumanPerformanceState.IGrip = {
      subject: "a",
      side: "right",
      prop: "baton",
      start: 1,
      end: 3,
      offset: { position: { x: 0, y: 0.1, z: 0 }, rotation: identity },
      hand: (t: number): IAutoMovieRigidTransform => ({
        position: { x: 0.5 * t, y: 1.0, z: 0 },
        rotation: identity,
      }),
    };
    const flight = {
      subject: "a",
      side: "right" as const,
      prop: "baton",
      launch: 3,
      supersededAt: 4,
      frame: (t: number): IAutoMovieRigidTransform => ({
        position: { x: 1.5 + (t - 3), y: 2.0, z: 0 },
        rotation: identity,
      }),
    };
    const propState: IAutoMovieMotionHumanPerformanceState.IPropState = {
      prop: baton,
      grips: [grip],
      flights: [flight],
      frame: () => restFrame,
    };

    const { frame } = prepareHumanPropFrame(
      emptyState(),
      propState,
      [grip],
      [flight],
    );
    assert.ok(vclose(frame(0.5).position, restFrame.position, 1e-12));
    assert.ok(vclose(frame(2.0).position, { x: 1.0, y: 1.1, z: 0 }, 1e-12));
    assert.ok(vclose(frame(3.5).position, { x: 2.0, y: 2.0, z: 0 }, 1e-12));
    assert.ok(vclose(frame(4.5).position, { x: 1.5, y: 1.1, z: 0 }, 1e-12));
  });
});
