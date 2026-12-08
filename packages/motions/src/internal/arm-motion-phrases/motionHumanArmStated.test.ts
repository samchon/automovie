import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanArmPlanned } from "@automovie/interface";

import { motionHumanArmStated } from "./motionHumanArmStated";

describe("motionHumanArmStated (#4780)", () => {
  test("recovers trapezoid reach transitions within 1e-12 s with bounded bisection reads", () => {
    function trapezoid(t: number): number {
      if (t <= 0.2 || t >= 0.8) return 0;
      if (t < 0.4) return (t - 0.2) / 0.2;
      if (t <= 0.6) return 1;
      return (0.8 - t) / 0.2;
    }

    let reads: number = 0;
    const span: IAutoMovieMotionHumanArmPlanned.ISpan | undefined =
      motionHumanArmStated(
        (t: number): number => {
          ++reads;
          return trapezoid(t);
        },
        0,
        1,
      );

    assert.ok(span !== undefined);
    assert.ok(Math.abs(span.start - 0.2) <= 1e-12, `start=${span.start}`);
    assert.ok(Math.abs(span.ready - 0.4) <= 1e-12, `ready=${span.ready}`);
    assert.ok(Math.abs(span.relax - 0.6) <= 1e-12, `relax=${span.relax}`);
    assert.ok(Math.abs(span.end - 0.8) <= 1e-12, `end=${span.end}`);

    const gridReads: number = 241;
    const maxPerCrossing: number = Math.ceil(Math.log2(1 / 240 / 1e-12));
    assert.equal(reads, gridReads + 4 * maxPerCrossing);
  });

  test("returns undefined with zero bisection work when weight never leaves zero", () => {
    let reads: number = 0;
    const span: IAutoMovieMotionHumanArmPlanned.ISpan | undefined =
      motionHumanArmStated(
        (): number => {
          ++reads;
          return 0;
        },
        0,
        1,
      );

    assert.equal(span, undefined);
    assert.equal(reads, 241);
  });

  test("holds relax and end at the window end when weight remains 1", () => {
    const span: IAutoMovieMotionHumanArmPlanned.ISpan | undefined =
      motionHumanArmStated(
        (t: number): number => (t <= 0.25 ? 0 : t >= 0.5 ? 1 : (t - 0.25) / 0.25),
        0,
        1,
      );

    assert.ok(span !== undefined);
    assert.ok(Math.abs(span.start - 0.25) <= 1e-12);
    assert.ok(Math.abs(span.ready - 0.5) <= 1e-12);
    assert.equal(span.relax, 1);
    assert.equal(span.end, 1);
  });
});
