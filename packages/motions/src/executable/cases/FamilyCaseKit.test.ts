import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, throwsError } from "@automovie/config";
import type {
  IAutoMovieCompilerMotion,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { assertDeepClose } from "../../internal/test/motions/assertDeepClose";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";

/**
 * The capture families' shared kit: a bone's drift via compiler frame comparison,
 * an action's event second from a retained reader, the drawn instants, and a
 * refused case standing in for a refused performance.
 */
describe("FamilyCaseKit", () => {
  test("reads bone drift through compiler compareFrames over an interval", () => {
    const calls: IAutoMovieCompilerMotion.IFrameComparison[] = [];
    const playback = {
      motion: {
        compareFrames(
          _reader: IAutoMoviePerformanceReader,
          request: IAutoMovieCompilerMotion.IFrameComparison,
        ) {
          calls.push(request);
          return { success: true as const, value: { value: 0.5, filmSecond: 0.5 } };
        },
      } as unknown as IAutoMovieCompilerMotion,
      reader: {} as IAutoMoviePerformanceReader,
    };
    const target: IAutoMovieCompilerMotion.ComparisonFrame = {
      type: "point",
      point: { x: 0, y: 1, z: 0 },
    };
    const drift = FamilyCaseKit.drift(playback, "a", "rightHand", target, { start: 0, end: 0.5 });
    assert.ok(nclose(drift, 0.5, 1e-9), `${drift}`);
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0]!.first, { type: "joint", performer: "a", path: ["rightHand"] });
    assert.deepEqual(calls[0]!.second, target);
    assert.equal(calls[0]!.measure, "distance");
    assert.equal(calls[0]!.extremum, "maximum");
  });

  test("reads a wave over 3 to 4 s peaking a quarter in at 3.25 s and refuses an event no action has", () => {
    const reader = {
      actions: [
        {
          performer: "a",
          action: "wave",
          entry: 3,
          interval: { start: 3, end: 4 },
          events: [{ name: "peak", filmSecond: 3.25 }],
        },
      ],
      events: [],
    } as unknown as IAutoMoviePerformanceReader;
    assert.ok(nclose(FamilyCaseKit.event(reader, "peak"), 3.25, 1e-12));
    assert.ok(throwsError(() => FamilyCaseKit.event(reader, "jump")));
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
