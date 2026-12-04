import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieTwoBoneIK } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { throwsError } from "../../../../test/src/features/internal/throwsError";

export function test_engine_kinematics_solve_two_bone_ik(): void {
  const solve = AutoMovieEngineKinematics.prepareSolveTwoBoneIK(3, 4);
  const right: IAutoMovieTwoBoneIK = solve(5);
  assert.ok(
    nclose(right.bend, 90, ROUNDING) &&
    nclose(right.lift, (Math.acos(0.6) * 180) / Math.PI, ROUNDING) &&
    !right.clamped,
    "the 3-4-5 triangle",
  );
  const straight: IAutoMovieTwoBoneIK = solve(7);
  assert.ok(
    nclose(straight.bend, 180, ROUNDING) &&
    nclose(straight.lift, 0, ROUNDING) &&
    !straight.clamped,
    "stretched",
  );
  const over: IAutoMovieTwoBoneIK = solve(10);
  assert.ok(over.clamped && nclose(over.bend, 180, ROUNDING), "clamped");
  const folded: IAutoMovieTwoBoneIK = solve(1);
  assert.ok(nclose(folded.bend, 0, ROUNDING) && nclose(folded.lift, 180, ROUNDING), "folded");
  assert.ok(
    throwsError(() => AutoMovieEngineKinematics.prepareSolveTwoBoneIK(0, 4), "upper length must be > 0"),
    "a zero bone",
  );
}

/** Rounding of one law-of-cosines `acos`. */
const ROUNDING: number = 1e-9;
