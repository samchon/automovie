import {
  AutoMovieEngineKinematics,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type { IAutoMovieFitDigitDescent } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

const RAD: number = Math.PI / 180;
const STEP: number = AutoMovieEngineRomTolerance;
export function test_engine_kinematics_digit_mixed_jacobian(): void {
  const mixed: number[] = fit(true);
  const numerical: number[] = fit(false);
  assert.ok(
    [mixed, numerical].every((values: number[]): boolean => Math.abs(values[0]! - FIRST) <= STEP &&
    Math.abs(values[1]! - SECOND) <= STEP) &&
    mixed.every((value: number, i: number): boolean => Math.abs(value - numerical[i]!) <= STEP),
    "both descents fit the two angles within their resolution",
  );
}
const FIRST: number = 30;

const SECOND: number = 40;

/** Expose the opening probes and compare every accepted primary Jacobian. */
function fit(mixed: boolean): number[] {
  let openingReads: number = 0;
  let linearized: boolean = false;
  return AutoMovieEngineKinematics.prepareFitDigitDescent(2, {
    step: STEP,
    project: (x: readonly number[]): number[] => [
      Math.max(0, Math.min(80, x[0]!)),
      Math.max(0, Math.min(80, x[1]!)),
    ],
    read: (x: readonly number[]): IAutoMovieFitDigitDescent.IReading => {
      if (!linearized) ++openingReads;
      const a: number = x[0]! * RAD;
      const b: number = x[1]! * RAD;
      return {
        primary: [
          Math.sin(a) - Math.sin(FIRST * RAD),
          Math.sin(b) - Math.sin(SECOND * RAD),
        ],
        secondary: [a - b + (SECOND - FIRST) * RAD],
        ...(mixed
          ? {
              jacobianColumns: (): readonly (readonly number[] | undefined)[] =>
                [[Math.cos(a) * RAD, 0, RAD], undefined],
            }
          : {}),
      };
    },
    tolerance: (
      x: readonly number[],
      rows: readonly (readonly number[])[],
    ): number => {
      if (!linearized)
        assert.deepEqual(
          openingReads,
          mixed ? 3 : 5,
          "one opening read plus two probes per missing column",
        );
      linearized = true;
      assert.ok(
        Math.abs(rows[0]![0]! - Math.cos(x[0]! * RAD) * RAD) <= 1e-6 &&
    Math.abs(rows[1]![1]! - Math.cos(x[1]! * RAD) * RAD) <= 1e-6 &&
    Math.abs(rows[0]![1]!) <= 1e-6 &&
    Math.abs(rows[1]![0]!) <= 1e-6,
        "primary columns agree with the sine derivatives within 1e-6 per degree",
      );
      return 0;
    },
  })([15, 0]);
}
