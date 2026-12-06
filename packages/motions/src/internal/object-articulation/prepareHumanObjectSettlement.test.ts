import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { createHumanPerformanceIndex } from "../action-placement/createHumanPerformanceIndex";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareHumanObjectSettlement } from "./prepareHumanObjectSettlement";

describe("prepareHumanObjectSettlement", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  function stateWithWriters(
    prop: IAutoMovieMotionHumanProp,
    writers: IAutoMovieMotionHumanPerformanceState.IWriter[],
  ): { self: IHumanPerformanceState; propState: IAutoMovieMotionHumanPerformanceState.IPropState } {
    const propState: IAutoMovieMotionHumanPerformanceState.IPropState = {
      prop,
      grips: [],
      flights: [],
      frame: () => prop.frame,
      writers: () => writers,
      travel: () => undefined,
    };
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
      index: createHumanPerformanceIndex(),
      placements: [],
    };
    return { self, propState };
  }

  test("installs settled travel across sequential writers and refuses overlapping drives or out-of-range articulation", () => {
    const door: IAutoMovieMotionHumanProp = {
      subject: "door",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      points: {},
      articulate: (travels) => {
        if ((travels.hinge ?? 0) > 90) throw new Error("hinge exceeds 90 deg");
        return { affordances: [], shapes: [] };
      },
    };
    const w1: IAutoMovieMotionHumanPerformanceState.IWriter = {
      articulation: "hinge",
      leader: "hinge",
      start: 0,
      end: 1.0,
      travel: (t) => 60 * t,
      source: {
        subject: "a",
        name: "open",
        offset: 0,
        entryTime: 0,
        end: 1,
        motion: { end: 1, drives: [], contacts: [], events: [], defaults: [], pose: () => ({ root: null, joints: [] }) },
        composed: { representative: () => 0 },
      },
    };
    const w2: IAutoMovieMotionHumanPerformanceState.IWriter = {
      ...w1,
      start: 1.0,
      end: 2.0,
      travel: (t) => 60 - 30 * (t - 1.0),
      source: { ...w1.source!, subject: "b", name: "halfClose", entryTime: 1, end: 2 },
    };

    const { self, propState } = stateWithWriters(door, [w1, w2]);
    const apply = prepareHumanObjectSettlement(self);
    apply();
    assert.ok(nclose(propState.travel!(0.5)!.hinge!, 30, 1e-12));
    assert.ok(nclose(propState.travel!(1.5)!.hinge!, 45, 1e-12));

    const overlapping = stateWithWriters(door, [
      w1,
      { ...w2, start: 0.8 },
    ]);
    assert.throws(
      () => prepareHumanObjectSettlement(overlapping.self),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "cut" &&
        err.axis === "drives",
    );

    const outOfRange = stateWithWriters(door, [
      { ...w1, travel: (t) => 120 * t },
    ]);
    assert.throws(
      () => prepareHumanObjectSettlement(outOfRange.self),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "parameter" &&
        err.axis === "drives",
    );
  });
});
