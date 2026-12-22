import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, throwsError } from "@automovie/config";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerMotion,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { assertDeepClose } from "../../internal/test/motions/assertDeepClose";
import { heldPose, humanPerformer, motionSession } from "../../internal/test/motions/humanPerformance";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/FamilyCaseKit.test.ts",
  line: 16,
  column: 3,
};

/**
 * The capture families' shared kit: a bone's drift via compiler frame comparison,
 * an action's event second from a retained reader, the drawn instants, and a
 * refused case standing in for a refused performance.
 */
describe("FamilyCaseKit", () => {
  test("reads bone drift through compiler compareFrames over an interval", () => {
    const compiler = motionSession();
    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "family-case-kit-drift",
      location,
      performers: [humanPerformer(location, "a", [heldPose("stand", 0.5)])],
    };
    const prepared = compiler.motion.author.prepare(performance, {
      frames: [{ type: "joint", performer: "a", path: ["rightHand"] }],
    });
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const reader = prepared.value;
    const target: IAutoMovieCompilerMotion.ComparisonFrame = {
      type: "point",
      point: { x: 0, y: 1, z: 0 },
    };
    const interval = { start: 0, end: 0.5 };
    const expected = compiler.motion.audit.compareFrames(reader, {
      first: { type: "joint", performer: "a", path: ["rightHand"] },
      second: target,
      measure: "distance",
      extremum: "maximum",
      at: { interval, rate: { numerator: 24, denominator: 1 } },
    });
    if (!expected.success) assert.fail(JSON.stringify(expected.errors));
    const drift = FamilyCaseKit.drift(
      { motion: compiler.motion, reader },
      "a",
      "rightHand",
      target,
      interval,
    );
    assert.ok(nclose(drift, expected.value.value, 1e-9), `${drift} vs ${expected.value.value}`);
  });

  test("reads a wave over 3 to 4 s peaking a quarter in at 3.25 s and refuses an event no action has", () => {
    const compiler = motionSession();
    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "family-case-kit-event",
      location,
      performers: [
        humanPerformer(location, "a", [
          heldPose("stand", 3),
          {
            name: "wave",
            law: {
              type: "human",
              timing: { type: "input" },
              base: { type: "entered", props: {} },
              parts: [],
              policy: {},
            },
            binding: {
              timing: {
                phases: [
                  { name: "rise", length: 0.25, fixed: true, event: false },
                  { name: "peak", length: 0.75, fixed: true, event: true },
                ],
              },
            },
          },
        ]),
      ],
    };
    const prepared = compiler.motion.author.prepare(performance);
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    assert.ok(nclose(FamilyCaseKit.event(prepared.value, "peak"), 3.25, 1e-12));
    assert.ok(throwsError(() => FamilyCaseKit.event(prepared.value, "jump")));
  });

  test("draws a one-second performance every 0.25 s with a hit at 0.3 s replacing the 0.25 s instant", () => {
    assertDeepClose(FamilyCaseKit.times({ start: 0, end: 1 }, 0.25, [[0.3, "hit"]]), [
      { time: 0, label: "0.00 s" },
      { time: 0.3, label: "hit" },
      { time: 0.5, label: "0.50 s" },
      { time: 0.75, label: "0.75 s" },
      { time: 1, label: "1.00 s" },
    ] satisfies IMotionCaptureCase.ITime[]);
  });

  test("yields null for a throwing build and appends its refused case with the thrown message", () => {
    const out: IMotionCaptureCase[] = [];
    const built: number | null = FamilyCaseKit.attempt(
      out,
      "kick",
      (): number => {
        throw new Error("out of reach");
      },
    );
    assert.equal(built, null);
    assert.deepStrictEqual(out, [
      {
        name: "kick",
        times: [{ time: 0, label: "refused" }],
        performers: [],
        verdicts: [{ name: "planned", passed: false, detail: "out of reach" }],
      },
    ]);
  });
});
