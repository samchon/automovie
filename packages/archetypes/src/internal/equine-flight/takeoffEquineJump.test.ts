import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import type { IQuadrupedStridePlanPlan } from "../quadruped-gait/IQuadrupedStridePlanPlan";
import type { IQuadrupedStridePlanPreparedStride } from "../quadruped-gait/IQuadrupedStridePlanPreparedStride";
import { takeoffEquineJump } from "./takeoffEquineJump";

type Offsets = Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>>;

/** A left-lead canter: trailing right hind, then the left-hind and right-fore diagonal, then the leading left fore. */
const LEFT: Offsets = { rightHind: 0, leftHind: 0.25, rightFore: 0.25, leftFore: 0.5 };
const RIGHT: Offsets = { leftHind: 0, rightHind: 0.25, leftFore: 0.25, rightFore: 0.5 };

/** Each limb lands once per stride at its offset; a stride lasts 0.6 s. */
function strides(offsets: Offsets): IQuadrupedStridePlanPlan {
  return {
    total: 10,
    strideOf: () => {
      throw new Error("unused");
    },
    phaseAt: (t: number): number => t / 0.6,
    secondsAt: (phase: number): number => phase * 0.6,
    landing: (limb: AutoMovieArchetypeQuadrupedBody.Limb, index: number): number => index + offsets[limb],
    latest: (limb: AutoMovieArchetypeQuadrupedBody.Limb, phase: number): number => Math.floor(phase - offsets[limb]),
  };
}

function stride(
  lead: AutoMovieArchetypeQuadrupedGait.Lead,
  timing: AutoMovieArchetypeQuadrupedGait.ITiming,
): IQuadrupedStridePlanPreparedStride {
  return { gait: "canter", lead, timing: () => timing };
}

function near(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) < 1e-12;
}

describe("takeoffEquineJump", (): void => {
  const timing = { stride: 0.6, deviation: 0.05, duty: 0.4, hindDuty: 0.35 };

  test("pushes off both hinds after the trailing hind's landing and lands the non-leading fore", (): void => {
    const candidate = takeoffEquineJump(strides(LEFT), 3, stride("left", timing));
    assert.ok(candidate !== undefined);
    // The right hind lands first at 4; the left hind is moved 0.05 later; liftoff follows its hind duty.
    const [hind, fore] = candidate.moved;
    assert.ok(hind !== undefined && fore !== undefined);
    assert.equal(hind.limb, "leftHind");
    assert.equal(hind.index, 4);
    assert.ok(near(hind.phase, 4.05));
    assert.equal(fore.limb, "rightFore");
    assert.equal(fore.index, 4);
    assert.ok(near(candidate.push, 4.05));
    assert.ok(near(candidate.takeoff, 4.4));
    assert.ok(near(candidate.landing, 4.45));
    assert.ok(near(fore.phase, candidate.landing));
    assert.ok(near(candidate.hold, 4.425));
    assert.ok(near(candidate.absorb, 4.85));
    assert.equal(candidate.approach, 2.5);
    assert.equal(candidate.recovery, 5.5);
  });

  test("mirrors the hinds and fores on the right lead", (): void => {
    const candidate = takeoffEquineJump(strides(RIGHT), 3, stride("right", timing));
    assert.ok(candidate !== undefined);
    assert.deepEqual(
      candidate.moved.map((moved): string => moved.limb),
      ["rightHind", "leftFore"],
    );
  });

  test("falls back to the stride's duty without a hind duty", (): void => {
    const candidate = takeoffEquineJump(strides(LEFT), 3, stride("left", { stride: 0.6, deviation: 0.05, duty: 0.3 }));
    assert.ok(candidate !== undefined && near(candidate.takeoff, 4.35));
  });

  test("refuses a stride whose landing fore would come at or after the leading fore's next landing", (): void => {
    assert.equal(takeoffEquineJump(strides(LEFT), 3, stride("left", { ...timing, hindDuty: 0.45 })), undefined);
  });
});
