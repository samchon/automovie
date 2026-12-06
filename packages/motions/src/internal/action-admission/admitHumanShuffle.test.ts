import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareAuthoredHumanPhaseSequence } from "../phase-clock/prepareAuthoredHumanPhaseSequence";
import { admitHumanShuffle } from "./admitHumanShuffle";

type Instant = "start" | "move" | "end";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

async function makePhases(): Promise<IAutoMovieMotionHumanPhases<Instant>> {
  const body: IAutoMovieMotionHumanBody = await BODY;
  return prepareAuthoredHumanPhaseSequence(motionActionContext(body, {}), {
    phases: [{ name: "move", length: 1, fixed: true, event: false }],
  });
}

function props(
  phases: IAutoMovieMotionHumanPhases<Instant>,
  overrides: Partial<IAutoMovieMotionHumanStep.IShuffle<Instant>> = {},
): IAutoMovieMotionHumanStep.IShuffle<Instant> {
  return {
    phases,
    travel: { x: 0, y: 0, z: 0.3 },
    start: "start",
    end: "end",
    ...overrides,
  };
}

describe("admitHumanShuffle", () => {
  test("admits travelling steps, pure turns, lead swaps, airborne landings, and valid pivot turns", async () => {
    const phases: IAutoMovieMotionHumanPhases<Instant> = await makePhases();
    const zero = { x: 0, y: 0, z: 0 };
    assert.doesNotThrow(() =>
      admitHumanShuffle(props(phases), {
        count: 2,
        travel: { x: 0, y: 0, z: 0.3 },
        turn: 0,
        swap: false,
        airborne: undefined,
      }),
    );
    assert.doesNotThrow(() =>
      admitHumanShuffle(
        props(phases, { travel: zero, pivot: "left", first: "right", free: true }),
        {
          count: 1,
          travel: zero,
          turn: 45,
          swap: false,
          airborne: undefined,
        },
      ),
    );
    assert.doesNotThrow(() =>
      admitHumanShuffle(props(phases, { travel: zero }), {
        count: 1,
        travel: zero,
        turn: 0,
        swap: true,
        airborne: undefined,
      }),
    );
    assert.doesNotThrow(() =>
      admitHumanShuffle(props(phases, { travel: zero }), {
        count: 1,
        travel: zero,
        turn: 0,
        swap: false,
        airborne: "right",
      }),
    );
  });

  test("refuses non-integer or non-positive counts", async () => {
    const phases: IAutoMovieMotionHumanPhases<Instant> = await makePhases();
    for (const count of [0, -1, 1.5])
      assert.throws(
        () =>
          admitHumanShuffle(props(phases), {
            count,
            travel: { x: 0, y: 0, z: 0.3 },
            turn: 0,
            swap: false,
            airborne: undefined,
          }),
        {
          name: "HumanRefusal",
          kind: "parameter",
          axis: "count",
          value: count,
          feasible: {
            kind: "range",
            minimum: 1,
            maximum: null,
            unit: "",
            whole: true,
          },
        },
      );
  });

  test("refuses an inert step, free without pivot, pivoting with travel or swap, and stepping first with the pivot foot", async () => {
    const phases: IAutoMovieMotionHumanPhases<Instant> = await makePhases();
    const zero = { x: 0, y: 0, z: 0 };

    assert.throws(
      () =>
        admitHumanShuffle(props(phases, { travel: zero }), {
          count: 1,
          travel: zero,
          turn: 0,
          swap: false,
          airborne: undefined,
        }),
      { name: "HumanRefusal", kind: "parameter", axis: "travel", value: zero },
    );

    assert.throws(
      () =>
        admitHumanShuffle(props(phases, { free: true }), {
          count: 1,
          travel: { x: 0, y: 0, z: 0.3 },
          turn: 0,
          swap: false,
          airborne: undefined,
        }),
      { name: "HumanRefusal", kind: "parameter", axis: "free", value: true },
    );

    for (const shuffle of [
      { count: 1, travel: { x: 0, y: 0, z: 0.2 }, turn: 30, swap: false, airborne: undefined },
      { count: 1, travel: zero, turn: 30, swap: true, airborne: undefined },
    ])
      assert.throws(
        () => admitHumanShuffle(props(phases, { pivot: "left" }), shuffle),
        { name: "HumanRefusal", kind: "parameter", axis: "pivot", value: "left" },
      );

    assert.throws(
      () =>
        admitHumanShuffle(
          props(phases, { travel: zero, pivot: "right", first: "right" }),
          {
            count: 1,
            travel: zero,
            turn: 30,
            swap: false,
            airborne: undefined,
          },
        ),
      { name: "HumanRefusal", kind: "parameter", axis: "first", value: "right" },
    );
  });
});
