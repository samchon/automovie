import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFitDigitDescent } from "@automovie/interface";
import { prepareFitDigitDescent } from "./prepareFitDigitDescent";

describe("prepareFitDigitDescent", () => {
  test("uses the accepted reading for a pinned axis and a one-sided bound", (): void => {
    const samples: number[][] = [];
    const fit: ReturnType<typeof prepareFitDigitDescent> = prepareFitDigitDescent(2, {
      step: 0.125,
      project: (x: readonly number[]): number[] => [3, Math.max(0, x[1]!)],
      read: (x: readonly number[]): IAutoMovieFitDigitDescent.IReading => {
        samples.push([...x]);
        return { primary: [x[0]! - 3 + 2 * x[1]!], secondary: [] };
      },
      tolerance: (_x: readonly number[], J: readonly (readonly number[])[]): number => {
        assert.deepEqual(J, [[0, 2]]);
        return 0;
      },
    });
    assert.deepEqual(fit([4, -1]), [3, 0]);
    assert.deepEqual(samples, [[3, 0], [3, 0.125]]);
  });

  test("an admitted feasibility task needs no closer solution", (): void => {
    let reads: number = 0;
    const fit: ReturnType<typeof prepareFitDigitDescent> = prepareFitDigitDescent(1, {
      step: 1e-6,
      stopAtTolerance: true,
      project: (x: readonly number[]): number[] => [...x],
      read: ([x]: readonly number[]): IAutoMovieFitDigitDescent.IReading => {
        ++reads;
        return { primary: [x!], secondary: [], jacobian: (): number[][] => [[1]] };
      },
      tolerance: (): number => 1 / 16,
    });
    assert.equal(fit([1 / 32])[0], 1 / 32);
    assert.equal(reads, 1);
  });

  test("projects only the affected axis while retaining every admission row", (): void => {
    let vectors: number = 0;
    const probes: number[] = [];
    const fit: ReturnType<typeof prepareFitDigitDescent> = prepareFitDigitDescent(3, {
      step: 1e-6,
      stopAtTolerance: true,
      project: (x: readonly number[]): number[] => {
        ++vectors;
        return [...x];
      },
      projectCoordinate: (i: number, value: number): number => {
        probes.push(i);
        return value;
      },
      read: (x: readonly number[]): IAutoMovieFitDigitDescent.IReading => ({
        primary: [x[0]!, 0],
        secondary: [],
        jacobian: (): number[][] => [[1, 0, 0], [0, 0, 0]],
      }),
      tolerance: (_x: readonly number[], rows: readonly (readonly number[])[]): number => {
        assert.deepEqual(rows, [[1, 0, 0], [0, 0, 0]]);
        return 0.01;
      },
    });
    const result: number[] = fit([1, 3, 7]);
    assert.ok(Math.abs(result[0]!) < 0.01);
    assert.deepEqual(result.slice(1), [3, 7]);
    assert.deepEqual(probes, [0]);
    assert.equal(vectors, 2);
  });

  for (const analytic of [false, true])
    test(analytic ? "probes only the column the reader does not supply" : "probes both columns numerically", () => {
      let reads = 0;
      let opening = true;
      // Residuals (a - 12, 2b + 16): the Jacobian is diag(1, 2) and the root is (12, -8).
      const fit: ReturnType<typeof prepareFitDigitDescent> = prepareFitDigitDescent(2, {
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
