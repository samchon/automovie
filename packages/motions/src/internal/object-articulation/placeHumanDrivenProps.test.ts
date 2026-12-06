import type {
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../../test/src/support/motions/preparedMotion";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { placeHumanDrivenProps } from "./placeHumanDrivenProps";

describe("placeHumanDrivenProps", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  const propTrack: IAutoMovieMotionHumanPreparedProp = {
    type: "prop",
    prop: "cart",
    start: 0,
    end: 1.0,
    position: {
      times: [0, 1.0],
      width: 3,
      degree: 1,
      coefficients: [0, 2.0, 0, 0, 0, 0],
    },
    rotation: {
      times: [0, 1.0],
      width: 4,
      degree: 0,
      coefficients: [0, 0, 0],
      origins: [0, 0, 0, 1],
    },
  };

  test("registers prop spans on movable rigid props, clears removed previous tracks, and refuses fixed or weighted prop tracks", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const cart: IAutoMovieMotionHumanProp = {
      subject: "cart",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
    };
    const self = new HumanPerformanceState({
      seed: "unit",
      performers: [],
      props: [cart],
      composition: { type: "parallel", parts: [] },
    });
    const driven = self.props[0]!.driven!;

    const action = {
      name: "push",
      offset: 0,
      entryTime: 0,
      end: 1.0,
      context,
      motion: {
        ...preparedMotion.part({ tracks: [propTrack] }),
        end: 1.0,
        interrupts: {},
      },
    };

    placeHumanDrivenProps(self, action);
    assert.ok(vclose(driven.at(0.5)!.frame(0.5).position, { x: 1.0, y: 0, z: 0 }, 1e-12));

    // Re-placing with no prop tracks clears the previously registered span.
    action.motion = { ...action.motion, tracks: [] };
    placeHumanDrivenProps(self, action, [propTrack]);
    assert.equal(driven.at(0.5), undefined);
    action.motion = { ...action.motion, tracks: [propTrack] };

    // Weighted prop tracks are refused.
    assert.throws(
      () =>
        placeHumanDrivenProps(self, {
          ...action,
          motion: {
            ...action.motion,
            tracks: [
              {
                ...propTrack,
                weight: { times: [0, 1], width: 1, degree: 0, coefficients: [0.5] },
              },
            ],
          },
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.axis === "props.cart.track",
    );

    // Fixed props are refused.
    const fixedSelf = new HumanPerformanceState({
      seed: "unit",
      performers: [],
      props: [{ ...cart, fixed: true }],
      composition: { type: "parallel", parts: [] },
    });
    assert.throws(
      () => placeHumanDrivenProps(fixedSelf, action),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.axis === "props.cart.track",
    );
  });
});
