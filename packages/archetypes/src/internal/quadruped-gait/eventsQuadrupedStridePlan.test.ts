import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { eventsQuadrupedStridePlan } from "./eventsQuadrupedStridePlan";
import type { IQuadrupedStridePlanEvent } from "./IQuadrupedStridePlanEvent";
import type { IQuadrupedStridePlanPlan } from "./IQuadrupedStridePlanPlan";
import type { IQuadrupedStridePlanPreparedStride } from "./IQuadrupedStridePlanPreparedStride";
import type { IQuadrupedStridePlanStride } from "./IQuadrupedStridePlanStride";

const WALK: Record<AutoMovieArchetypeQuadrupedBody.Limb, number> = { leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 };

const TIMING: AutoMovieArchetypeQuadrupedGait.ITiming = { stride: 0.5, deviation: 0, duty: 0.5 };

/** Two strides of a walk pattern, half a second each, with the given strides from index two on. */
function plan(early: IQuadrupedStridePlanStride, late: IQuadrupedStridePlanStride): IQuadrupedStridePlanPlan {
  return {
    total: 2,
    strideOf: (index: number): IQuadrupedStridePlanPreparedStride => ({
      ...(index < 2 ? early : late),
      timing: (): AutoMovieArchetypeQuadrupedGait.ITiming => TIMING,
    }),
    phaseAt: (t: number): number => 2 * t,
    secondsAt: (phase: number): number => phase / 2,
    landing: (limb: AutoMovieArchetypeQuadrupedBody.Limb, index: number): number => index + WALK[limb],
    latest: (limb: AutoMovieArchetypeQuadrupedBody.Limb, phase: number): number => Math.floor(phase - WALK[limb]),
  };
}

const STEADY: IQuadrupedStridePlanPlan = plan({ gait: "walk", lead: "left" }, { gait: "walk", lead: "left" });

const LANDINGS: IQuadrupedStridePlanEvent[] = [
  { time: 0, label: "leftForeOn" },
  { time: 0.5, label: "leftForeOn" },
  { time: 1, label: "leftForeOn" },
  { time: 0.25, label: "rightForeOn" },
  { time: 0.75, label: "rightForeOn" },
  { time: 0.375, label: "leftHindOn" },
  { time: 0.875, label: "leftHindOn" },
  { time: 0.125, label: "rightHindOn" },
  { time: 0.625, label: "rightHindOn" },
];

describe("eventsQuadrupedStridePlan", (): void => {
  test("names every landing up to the plan's end in limb then stride order", (): void => {
    assert.deepEqual(eventsQuadrupedStridePlan(STEADY, false, Infinity), LANDINGS);
  });

  test("leaves out the neutral stance's phase-zero landings of a standing departure", (): void => {
    assert.deepEqual(eventsQuadrupedStridePlan(STEADY, true, Infinity), LANDINGS.slice(1));
  });

  test("leaves out hind landings from a slide's second on", (): void => {
    assert.deepEqual(
      eventsQuadrupedStridePlan(STEADY, false, 0.5),
      LANDINGS.filter((event: IQuadrupedStridePlanEvent): boolean => !event.label.includes("Hind") || event.time < 0.5),
    );
  });

  test("names a change of gait at the left fore landing that starts the new stride", (): void => {
    const events: IQuadrupedStridePlanEvent[] = eventsQuadrupedStridePlan(
      plan({ gait: "walk", lead: "left" }, { gait: "trot", lead: "left" }),
      false,
      Infinity,
    );
    assert.deepEqual(events.slice(LANDINGS.length), [{ time: 0.5, label: "gait:walk-trot" }]);
  });

  test("names a change of lead only in a leaded gait", (): void => {
    assert.deepEqual(
      eventsQuadrupedStridePlan(plan({ gait: "canter", lead: "left" }, { gait: "canter", lead: "right" }), false, Infinity).slice(LANDINGS.length),
      [{ time: 0.5, label: "lead:left-right" }],
    );
    assert.deepEqual(
      eventsQuadrupedStridePlan(plan({ gait: "trot", lead: "left" }, { gait: "trot", lead: "right" }), false, Infinity),
      LANDINGS,
    );
  });
});
