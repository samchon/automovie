import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";


import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareReadHumanGrips } from "./prepareReadHumanGrips";

describe("prepareReadHumanGrips", () => {
  test("reads the prop's prepared spans once they are published", () => {
    const grips: IAutoMovieMotionHumanPerformanceState.IGrip[] = [
      { subject: "ann", side: "left", start: 0, end: 1 },
    ];
    const state: IAutoMovieMotionHumanPerformanceState.IPropState = propState();
    const read: () => readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
      prepareReadHumanGrips(placed(state), "box");
    state.grips = grips;
    assert.equal(read(), grips);
  });

  test("collects no span for a prop no performer has placed a grip on", () => {
    assert.deepEqual(prepareReadHumanGrips(placed(propState()), "box")(), []);
  });

  test("assembles live spans from placed holds and prop-declared carriers until grips are prepared", () => {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState = propState({
      worn: {
        subject: "ann",
        bone: "head",
        offset: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    });
    const read: () => readonly IAutoMovieMotionHumanPerformanceState.IGrip[] =
      prepareReadHumanGrips(placed(state), "box");
    assert.equal(read().length, 1);
    assert.equal(read()[0]?.bone, "head");
  });
});

function propState(
  extra?: Partial<IAutoMovieMotionHumanProp>,
): IAutoMovieMotionHumanPerformanceState.IPropState {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  return {
    prop: { subject: "box", frame, points: {}, ...extra },
    sharedCarry: [],
    tethered: [],
    writers: () => [],
    travel: () => undefined,
    flights: () => [],
    frame: () => frame,
  };
}

function placed(
  state: IAutoMovieMotionHumanPerformanceState.IPropState,
): Pick<IHumanPerformanceState, "people" | "props" | "index"> {
  return {
    people: [],
    props: [state],
    index: {
      people: new Map(),
      props: new Map([["box", 0]]),
      anchors: new Map(),
      actions: new Map(),
    },
  };
}
