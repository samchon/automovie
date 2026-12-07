import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";


import { HumanPerformanceState } from "../performance-state/HumanPerformanceState";
import { prepareHumanObjectActiveTravel } from "./prepareHumanObjectActiveTravel";

describe("prepareHumanObjectActiveTravel", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("returns undefined when the prop is unregistered and forwards state.travel when registered", () => {
    const lid: IAutoMovieMotionHumanProp = {
      subject: "lid",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
    };
    const empty = new HumanPerformanceState({
      seed: "unit",
      performers: [],
      props: [],
      composition: { type: "parallel", parts: [] },
    });

    assert.equal(prepareHumanObjectActiveTravel(empty, lid)(1.0), undefined);

    const registered = new HumanPerformanceState({
      seed: "unit",
      performers: [],
      props: [lid],
      composition: { type: "parallel", parts: [] },
    });
    registered.props[0]!.travel = (t) => ({ hinge: 15 * t });
    assert.deepEqual(prepareHumanObjectActiveTravel(registered, lid)(2.0), { hinge: 30 });
  });
});
