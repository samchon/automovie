import { requireMotionValue } from "../test/motions/requireMotionValue";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { readMotionFinding } from "../test/motions/readMotionFinding";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { admitHumanShuffle } from "./admitHumanShuffle";

function refused(
  result: ReturnType<typeof admitHumanShuffle>,
  expected: Partial<IAutoMovieMotionError>,
): void {
  assert.equal(result.value, null);
  const finding: IAutoMovieMotionError = readMotionFinding(result);
  assert.partialDeepStrictEqual(finding, expected);
}

type Instant = "start" | "move" | "end";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

async function makePhases(): Promise<IAutoMovieMotionHumanPhases<Instant>> {
  const body: IAutoMovieMotionHumanBody = await BODY;
  return requireMotionValue(prepareAuthoredHumanPhaseSequenceResult(motionActionContext(body, {}), {
    phases: [{ name: "move", length: 1, fixed: true, event: false }],
  }));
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
  test("admits travelling steps, pure turns, lead swaps, airborne landings, and valid pivot turns", async (): Promise<void> => {
    const phases: IAutoMovieMotionHumanPhases<Instant> = await makePhases();
    const zero = { x: 0, y: 0, z: 0 };
    assert.ok(
      admitHumanShuffle(props(phases), {
        count: 2,
        travel: { x: 0, y: 0, z: 0.3 },
        turn: 0,
        swap: false,
        airborne: undefined,
      }).success,
    );
    assert.ok(
      admitHumanShuffle(
        props(phases, { travel: zero, pivot: "left", first: "right", free: true }),
        {
          count: 1,
          travel: zero,
          turn: 45,
          swap: false,
          airborne: undefined,
        },
      ).success,
    );
    assert.ok(
      admitHumanShuffle(props(phases, { travel: zero }), {
        count: 1,
        travel: zero,
        turn: 0,
        swap: true,
        airborne: undefined,
      }).success,
    );
    assert.ok(
      admitHumanShuffle(props(phases, { travel: zero }), {
        count: 1,
        travel: zero,
        turn: 0,
        swap: false,
        airborne: "right",
      }).success,
    );
  });

  test("admits whole turns and refuses a turn whose heading segments one track cannot store", async (): Promise<void> => {
    const phases: IAutoMovieMotionHumanPhases<Instant> = await makePhases();
    const zero = { x: 0, y: 0, z: 0 };
    const pivot = props(phases, { travel: zero, pivot: "left", first: "right", free: true });
    const step = (turn: number, count: number = 1) => ({ count, travel: zero, turn, swap: false, airborne: undefined });
    // One 18-coefficient segment per 90 degrees in an array of at most
    // 2^32 - 1 elements: floor(4294967295 / 18) = 238609294 segments.
    const most: number = 238609294 * 90;
    for (const turn of [360, -720, most, -most])
      assert.ok(admitHumanShuffle(pivot, step(turn)).success, `${turn} degrees`);
    for (const turn of [most + 1, -most - 1, 4e11])
      refused(admitHumanShuffle(pivot, step(turn)), {
        kind: "parameter",
        axis: "turn",
        value: turn,
        feasible: { kind: "range", minimum: -most, maximum: most, unit: "deg" },
      });
    // The steps share one track: two steps store half as many degrees each.
    const half: number = Math.floor(238609294 / 2) * 90;
    assert.ok(admitHumanShuffle(pivot, step(half, 2)).success);
    refused(admitHumanShuffle(pivot, step(half + 1, 2)), { kind: "parameter", axis: "turn", value: half + 1 });
  });

  test("refuses more steps than one track stores a heading segment for, turning or not", async (): Promise<void> => {
    const phases: IAutoMovieMotionHumanPhases<Instant> = await makePhases();
    const travel = { x: 0, y: 0, z: 0.3 };
    const step = (count: number) => ({ count, travel, turn: 0, swap: false, airborne: undefined });
    // Each step stores at least one 18-coefficient segment in an array of at
    // most 2^32 - 1 elements: floor(4294967295 / 18) = 238609294 steps.
    const steps: number = 238609294;
    assert.ok(admitHumanShuffle(props(phases), step(steps)).success);
    for (const count of [steps + 1, 2 ** 40])
      refused(admitHumanShuffle(props(phases), step(count)), {
        kind: "parameter",
        axis: "count",
        value: count,
        feasible: { kind: "range", minimum: 1, maximum: steps, unit: "", whole: true },
      });
  });

  test("refuses non-integer or non-positive counts", async (): Promise<void> => {
    const phases: IAutoMovieMotionHumanPhases<Instant> = await makePhases();
    for (const count of [0, -1, 1.5])
      refused(
        admitHumanShuffle(props(phases), {
            count,
            travel: { x: 0, y: 0, z: 0.3 },
            turn: 0,
            swap: false,
            airborne: undefined,
          }),
        {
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

  test("refuses an inert step, free without pivot, pivoting with travel or swap, and stepping first with the pivot foot", async (): Promise<void> => {
    const phases: IAutoMovieMotionHumanPhases<Instant> = await makePhases();
    const zero = { x: 0, y: 0, z: 0 };

    refused(
      admitHumanShuffle(props(phases, { travel: zero }), {
          count: 1,
          travel: zero,
          turn: 0,
          swap: false,
          airborne: undefined,
        }),
      { kind: "parameter", axis: "travel", value: zero },
    );

    refused(
      admitHumanShuffle(props(phases, { free: true }), {
          count: 1,
          travel: { x: 0, y: 0, z: 0.3 },
          turn: 0,
          swap: false,
          airborne: undefined,
        }),
      { kind: "parameter", axis: "free", value: true },
    );

    for (const shuffle of [
      { count: 1, travel: { x: 0, y: 0, z: 0.2 }, turn: 30, swap: false, airborne: undefined },
      { count: 1, travel: zero, turn: 30, swap: true, airborne: undefined },
    ])
      refused(
        admitHumanShuffle(props(phases, { pivot: "left" }), shuffle),
        { kind: "parameter", axis: "pivot", value: "left" },
      );

    refused(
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
      { kind: "parameter", axis: "first", value: "right" },
    );
  });
});
