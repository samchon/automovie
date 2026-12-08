import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IBalletStepAdmitted } from "./IBalletStepAdmitted";
import { admitBalletStep } from "./admitBalletStep";

describe("admitBalletStep", () => {
  test("admits default 35-degree turnout, rounds the five foot positions, and accepts single or double turns", () => {
    const defaults: IBalletStepAdmitted = admitBalletStep({}, 45);
    assert.deepEqual(defaults, { turnout: 35, position: 1, turns: 1 });

    const boundary: IBalletStepAdmitted = admitBalletStep(
      { turnout: 45, position: 3.6, turns: 2 },
      45,
    );
    assert.deepEqual(boundary, { turnout: 45, position: 4, turns: 2 });
    assert.equal(admitBalletStep({ turnout: 0 }, 45).turnout, 0);
  });

  test("refuses turnout beyond the hip range, positions outside 1..5, and turn counts other than 1 or 2", () => {
    for (const turnout of [-1, 46]) {
      assert.throws(
        () => admitBalletStep({ turnout }, 45),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "turnout" &&
          error.value === turnout,
      );
    }
    for (const position of [0, 6]) {
      assert.throws(
        () => admitBalletStep({ position }, 45),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "position" &&
          error.value === position,
      );
    }
    for (const turns of [0, 3]) {
      assert.throws(
        () => admitBalletStep({ turns }, 45),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "turns" &&
          error.value === turns,
      );
    }
  });
});
