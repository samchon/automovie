import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { standingPerformanceState } from "../../../../../test/src/support/motions/standingPerformanceState";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { prepareHumanPropFrame } from "./prepareHumanPropFrame";

describe("prepareHumanPropFrame", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const restFrame: IAutoMovieRigidTransform = {
    position: { x: 1, y: 0.4, z: -2 },
    rotation: identity,
  };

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
    const self = new HumanPerformanceState({
      seed: "unit",
      performers: [],
      props: [movingProp],
      composition: { type: "parallel", parts: [] },
    });

    const { frame } = prepareHumanPropFrame(self, self.props[0]!, [], []);
    assert.ok(vclose(frame(1.5).position, { x: 3, y: 0.5, z: -1.5 }, 1e-12));
  });

  test("transitions from rest frame to held custody, active flight, and frozen release pose", async () => {
    const baton: IAutoMovieMotionHumanProp = {
      subject: "baton",
      frame: restFrame,
      points: {},
    };
    const { state } = await standingPerformanceState([baton]);
    const segment = state.people[0]!.segments[0]!;
    const subject = state.people[0]!.performer.subject;
    const grip: IAutoMovieMotionHumanPerformanceState.IGrip = {
      subject,
      side: "right",
      start: 1,
      end: 3,
      offset: { position: { x: 0, y: 0.1, z: 0 }, rotation: identity },
      hand: (t: number): IAutoMovieRigidTransform => ({
        position: { x: 0.5 * t, y: 1.0, z: 0 },
        rotation: identity,
      }),
    };
    const flight: IAutoMovieMotionHumanPropFlight.IFlight = {
      prop: "baton",
      launch: 3,
      source: { ...segment, subject },
      published: {
        prop: "baton",
        time: 3,
        point: { x: 1.5, y: 2.0, z: 0 },
        velocity: { x: 1, y: 0, z: 0 },
      },
      projectile: {
        origin: { x: 1.5, y: 2.0, z: 0 },
        velocity: { x: 1, y: 0, z: 0 },
        gravity: { x: 0, y: 0, z: 0 },
      },
      at: (dt: number) => ({
        position: { x: 1.5 + dt, y: 2.0, z: 0 },
        velocity: { x: 1, y: 0, z: 0 },
      }),
      end: Infinity,
      supersededAt: 4,
      frame: (t: number): IAutoMovieRigidTransform => ({
        position: { x: 1.5 + (t - 3), y: 2.0, z: 0 },
        rotation: identity,
      }),
    };

    const { frame } = prepareHumanPropFrame(
      state,
      { ...state.props[0]!, activeFlight: undefined },
      [grip],
      [flight],
    );
    assert.ok(vclose(frame(0.5).position, restFrame.position, 1e-12));
    assert.ok(vclose(frame(2.0).position, { x: 1.0, y: 1.1, z: 0 }, 1e-12));
    assert.ok(vclose(frame(3.5).position, { x: 2.0, y: 2.0, z: 0 }, 1e-12));
    assert.ok(vclose(frame(4.5).position, { x: 1.5, y: 1.1, z: 0 }, 1e-12));
  });
});
