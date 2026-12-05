import type { IAutoMovieMotionHumanHeldWork } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHeldWork } from "./admitHeldWork";

const ACTIVE = { prop: "umbrella", duration: 0.5 };

test("preserves a tagged move and identifies all four saved work forms", () => {
  const drive = [{ articulation: "runner", to: 0.2 }];
  const placed = { ...ACTIVE, at: { out: 0.3, up: 1, forward: 0.2 } };
  const taken = { ...ACTIVE, take: { prop: "cap", point: "tip" } };
  const pushed = { ...ACTIVE, push: "runnerHandle", drive };
  const driven = { ...ACTIVE, drive };
  const tagged: IAutoMovieMotionHumanHeldWork.IParams = {
    ...driven,
    type: "drive",
  };
  assert.equal(admitHeldWork(tagged), tagged);
  assert.deepEqual(admitHeldWork(placed), { ...placed, type: "place" });
  assert.deepEqual(admitHeldWork(taken), { ...taken, type: "take" });
  assert.deepEqual(admitHeldWork(pushed), { ...pushed, type: "push" });
  assert.deepEqual(admitHeldWork(driven), { ...driven, type: "drive" });
});

test("refuses an empty articulation drive and a nonpositive duration", () => {
  const invalid: readonly [IAutoMovieMotionHumanHeldWork.IParams, string][] = [
    [{ ...ACTIVE, drive: [] }, "drive"],
    [{ ...ACTIVE, push: "runnerHandle", drive: [] }, "drive"],
    [{ ...ACTIVE, duration: 0, take: { prop: "cap", point: "tip" } }, "duration"],
    [{ ...ACTIVE, duration: -1, at: { out: 0, up: 1, forward: 0 } }, "duration"],
  ];
  for (const [params, axis] of invalid)
    assert.throws(
      () => admitHeldWork(params),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === axis,
    );
});
