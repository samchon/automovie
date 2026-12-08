import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, throwsError } from "@automovie/config";
import type {
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assertDeepClose } from "../../internal/test/motions/assertDeepClose";
import { resolvedBones } from "../../internal/test/motions/resolvedBones";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";

/**
 * The capture families' shared kit: a bone's drift from a moving point, an
 * action's event second, the drawn instants, and a refused case standing in for
 * a refused performance.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines reusable capture drift reads, event and frame selection, and refused case recording.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the shared kit against a moving point and action, an authored frame grid, and a throwing builder.
 * @evidence contracts/development/testing.md#independent-expectations The 0.5 m drift, event at 3.25 s and 0.25 s frame grid supply separate oracles. A refused case keeps the thrown message and has no figure.
 */
describe("FamilyCaseKit", () => {
  test("measures 0.5 m of drift for a hand moving along +X at 1 m/s over 0 to 0.5 s", () => {
    const hand: Parameters<typeof FamilyCaseKit.drift>[0] = {
      bones: () => (time: number): IAutoMovieResolvedBones =>
        resolvedBones([["rightHand", { x: time, y: 1, z: 0 }]]),
    };
    const drift: number = FamilyCaseKit.drift(
      hand,
      "a",
      "rightHand",
      (): IAutoMovieVector3 => ({ x: 0, y: 1, z: 0 }),
      0,
      0.5,
    );
    assert.ok(nclose(drift, 0.5, 1e-9), `${drift}`);
  });

  test("reads a wave over 3 to 4 s peaking a quarter in at 3.25 s and refuses an event no action has", () => {
    const waved: Parameters<typeof FamilyCaseKit.event>[0] = {
      segments: () => [
        {
          name: "wave",
          offset: 3,
          motion: { end: 1, events: [{ name: "peak", time: 0.25 }] },
        },
      ],
    };
    assert.ok(nclose(FamilyCaseKit.event(waved, "peak"), 3.25, 1e-12));
    assert.ok(throwsError(() => FamilyCaseKit.event(waved, "jump")));
  });

  test("draws a one-second performance every 0.25 s with a hit at 0.3 s replacing the 0.25 s instant", () => {
    assertDeepClose(FamilyCaseKit.times({ end: 1 }, 0.25, [[0.3, "hit"]]), [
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
