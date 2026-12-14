import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanSupportFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { SupportFrameFixture } from "../../test/motions/SupportFrameFixture";
import { requireMotionValue } from "../../test/motions/requireMotionValue";

import type { IBoardContext } from "./IBoardContext";
import { board } from "./board";
import { prepareAt } from "./prepareAt";

const { LEVEL, standingOn } = SupportFrameFixture;

/** The gait's speed the props are boarded at, m/s. */
const GAIT: number = 1.2;

/** Props `slow` and `fast` translating along +X 1 mm/s either side of the gait, from 0.5 s. */
function boarding(supports: IAutoMovieMotionHumanEntryState.ISupport[]): IBoardContext {
  return {
    entry: { supports },
    offset: 0.5,
    prop: (subject: string) => ({
      frame: (seconds: number): IAutoMovieRigidTransform => ({
        position: { x: (subject === "fast" ? GAIT + 1e-3 : GAIT - 1e-3) * seconds, y: 0, z: 0 },
        rotation: LEVEL,
      }),
    }),
    performer: (subject: string): never => {
      throw new Error(`no performer ${subject}`);
    },
  };
}

describe("board", () => {
  function boardAt(context: IBoardContext, subject: string): ReturnType<typeof board> {
    const frame: IAutoMovieMotionHumanSupportFrame.IFrame = requireMotionValue(
      prepareAt(context, { kind: "prop", subject })(context.offset),
    );
    return board(context, subject, GAIT, frame.velocity);
  }

  test("boards a prop no faster than the gait", () => {
    assert.deepEqual(boardAt(boarding([]), "slow"), { success: true, value: undefined });
  });

  test("refuses stepping onto a prop faster than the gait with its speed", () => {
    const result: ReturnType<typeof board> = boardAt(boarding([]), "fast");
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    const error: typeof result.errors[number] | undefined = result.errors[0];
    assert.ok(error);
    assert.equal(error.kind, "base");
    assert.equal(error.axis, "on");
    assert.equal(error.location?.filmTime, 0.5);
    assert.ok(Math.abs(Number(error.value) - (GAIT + 1e-3)) <= 1e-9);
    assert.deepEqual(error.feasible, { kind: "range", minimum: 0, maximum: GAIT, unit: "m/s" });
  });

  test("lets a body already standing on the fast prop stay on it", () => {
    assert.deepEqual(boardAt(boarding([standingOn("fast")]), "fast"), { success: true, value: undefined });
  });
});
