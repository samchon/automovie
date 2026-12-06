import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { prepareHumanPropSite } from "./prepareHumanPropSite";

describe("prepareHumanPropSite", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("composes articulated affordances, point overrides, and fallbacks, and refuses unknown points without fallback", () => {
    const worldFrame = { position: { x: 1, y: 0, z: 2 }, rotation: identity };
    const bike: IAutoMovieMotionHumanProp = {
      subject: "bike",
      frame: worldFrame,
      points: {
        seat: { point: { x: 0, y: 0.9, z: -0.2 }, normal: { x: 0, y: 1, z: 0 } },
      },
      point: (id) => (t, travel) =>
        id === "pedal"
          ? {
              point: { x: 1.1, y: 0.25 + (travel.crank ?? 0) + 0.01 * t, z: 2.1 },
              normal: { x: 0, y: 1, z: 0 },
            }
          : undefined,
    };
    const self = new HumanPerformanceState({
      seed: "unit",
      performers: [],
      props: [bike],
      composition: { type: "parallel", parts: [] },
    });
    const state = self.props[0]!;
    state.travel = () => ({ crank: 0.05 });

    const readSeat = prepareHumanPropSite(state, state.frame, "seat");
    assert.ok(vclose(readSeat(0).position, { x: 1, y: 0.9, z: 1.8 }, 1e-12));

    const readPedal = prepareHumanPropSite(state, state.frame, "pedal");
    assert.ok(vclose(readPedal(2).position, { x: 1.1, y: 0.32, z: 2.1 }, 1e-12));

    const readWithFallback = prepareHumanPropSite(
      state,
      state.frame,
      "missing",
      () => ({ position: { x: 9, y: 8, z: 7 }, rotation: identity }),
    );
    assert.ok(vclose(readWithFallback(0).position, { x: 9, y: 8, z: 7 }, 1e-12));

    const readMissing = prepareHumanPropSite(state, state.frame, "missing");
    assert.throws(
      () => readMissing(0),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "point",
    );
  });
});
