import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareAuthoredHumanPhaseSequence } from "../phase-clock/prepareAuthoredHumanPhaseSequence";
import { admitHumanShuffleClock } from "./admitHumanShuffleClock";

type Instant = "start" | "step" | "follow" | "end";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

async function makePhases(): Promise<IAutoMovieMotionHumanPhases<Instant>> {
  const body: IAutoMovieMotionHumanBody = await BODY;
  return prepareAuthoredHumanPhaseSequence(motionActionContext(body, {}), {
    phases: [
      { name: "step", length: 0.4, fixed: true, event: false },
      { name: "follow", length: 0.6, fixed: true },
    ],
  });
}

describe("admitHumanShuffleClock", () => {
  test("admits ordered step and drag follows that fit within the phases", async () => {
    const phases: IAutoMovieMotionHumanPhases<Instant> = await makePhases();
    const base: IAutoMovieMotionHumanStep.IShuffle<Instant> = {
      phases,
      travel: { x: 0, y: 0, z: 0.3 },
      start: "start",
      end: "follow",
    };
    assert.doesNotThrow(() =>
      admitHumanShuffleClock(
        {
          ...base,
          follow: { type: "step", start: "follow", end: "end" },
        },
        {
          count: 1,
          lift: 0,
          land: 0.4,
          trail: { start: 0.4, end: 1.0 },
          span: 1.0,
          end: 1.0,
        },
      ),
    );
    // A drag follow may begin as early as lift while the lead foot is airborne.
    assert.doesNotThrow(() =>
      admitHumanShuffleClock(
        {
          ...base,
          follow: { type: "drag", start: "start", end: "end" },
        },
        {
          count: 1,
          lift: 0.1,
          land: 0.5,
          trail: { start: 0.1, end: 0.9 },
          span: 0.8,
          end: 1.0,
        },
      ),
    );
  });

  test("refuses reversed primary or follow windows", async () => {
    const phases: IAutoMovieMotionHumanPhases<Instant> = await makePhases();
    const base: IAutoMovieMotionHumanStep.IShuffle<Instant> = {
      phases,
      travel: { x: 0, y: 0, z: 0.3 },
      start: "start",
      end: "follow",
    };
    assert.throws(
      () =>
        admitHumanShuffleClock(base, {
          count: 1,
          lift: 0.5,
          land: 0.5,
          trail: undefined,
          span: 0.2,
          end: 1.0,
        }),
      { name: "HumanRefusal", kind: "parameter", axis: "to", value: "follow" },
    );
    assert.throws(
      () =>
        admitHumanShuffleClock(
          { ...base, follow: { type: "step", start: "follow", end: "end" } },
          {
            count: 1,
            lift: 0,
            land: 0.4,
            trail: { start: 0.6, end: 0.6 },
            span: 0.6,
            end: 1.0,
          },
        ),
      { name: "HumanRefusal", kind: "parameter", axis: "follow.to", value: "end" },
    );
  });

  test("refuses a step follow lifting before landing and a drag starting before lifting", async () => {
    const phases: IAutoMovieMotionHumanPhases<Instant> = await makePhases();
    const base: IAutoMovieMotionHumanStep.IShuffle<Instant> = {
      phases,
      travel: { x: 0, y: 0, z: 0.3 },
      start: "start",
      end: "follow",
    };
    assert.throws(
      () =>
        admitHumanShuffleClock(
          { ...base, follow: { type: "step", start: "step", end: "end" } },
          {
            count: 1,
            lift: 0.1,
            land: 0.5,
            trail: { start: 0.3, end: 0.8 },
            span: 0.7,
            end: 1.0,
          },
        ),
      {
        name: "HumanRefusal",
        kind: "parameter",
        axis: "follow.from",
        value: "step",
        feasible: { kind: "range", minimum: 0.5, maximum: null, unit: "s" },
      },
    );
    assert.throws(
      () =>
        admitHumanShuffleClock(
          { ...base, follow: { type: "drag", start: "start", end: "end" } },
          {
            count: 1,
            lift: 0.2,
            land: 0.5,
            trail: { start: 0.1, end: 0.8 },
            span: 0.6,
            end: 1.0,
          },
        ),
      {
        name: "HumanRefusal",
        kind: "parameter",
        axis: "follow.from",
        value: "start",
        feasible: { kind: "range", minimum: 0.2, maximum: null, unit: "s" },
      },
    );
  });

  test("refuses repeated steps whose total span outlasts the phases, stating the maximum whole count", async () => {
    const phases: IAutoMovieMotionHumanPhases<Instant> = await makePhases();
    const base: IAutoMovieMotionHumanStep.IShuffle<Instant> = {
      phases,
      travel: { x: 0, y: 0, z: 0.3 },
      start: "start",
      end: "follow",
    };
    // 0.1 + 3 * 0.4 = 1.3 > 1.0; floor((1.0 - 0.1) / 0.4) = 2.
    assert.throws(
      () =>
        admitHumanShuffleClock(base, {
          count: 3,
          lift: 0.1,
          land: 0.5,
          trail: undefined,
          span: 0.4,
          end: 1.0,
        }),
      {
        name: "HumanRefusal",
        kind: "parameter",
        axis: "count",
        value: 3,
        feasible: {
          kind: "range",
          minimum: 1,
          maximum: 2,
          unit: "",
          whole: true,
        },
      },
    );
  });
});
