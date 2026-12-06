import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFitDigitDescent } from "./prepareFitDigitDescent";

describe("prepareFitDigitDescent", () => {
  for (const analytic of [false, true])
    test(analytic ? "probes only the column the reader does not supply" : "probes both columns numerically", () => {
      let reads = 0;
      let opening = true;
      // Residuals (a - 12, 2b + 16): the Jacobian is diag(1, 2) and the root is (12, -8).
      const fit = prepareFitDigitDescent(2, {
        step: 0.01,
        project: (angles: readonly number[]): number[] => angles.map((angle: number): number => Math.max(-30, Math.min(30, angle))),
        read: ([a, b]: readonly number[]) => {
          ++reads;
          return {
            primary: [a! - 12, 2 * b! + 16],
            secondary: [],
            jacobianColumns: analytic ? () => [[1, 0], undefined] : undefined,
          };
        },
        tolerance: (_angles: readonly number[], rows: readonly (readonly number[])[]): number => {
          // One read at the start plus one probe per numerical column.
          if (opening) assert.equal(reads, analytic ? 3 : 5);
          opening = false;
          assert.deepEqual(
            rows.map((row: readonly number[]): number[] => row.map((x: number): number => Math.round(x * 1e6) / 1e6)),
            [
              [1, 0],
              [0, 2],
            ],
          );
          return 0;
        },
      });
      const [a, b] = fit([0, 0]);
      assert.equal(opening, false);
      assert.ok(Math.abs(a! - 12) <= 0.01);
      assert.ok(Math.abs(b! + 8) <= 0.01);
    });
});
