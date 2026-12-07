import type { IXpbdLoopMotorRow } from "./IXpbdLoopMotorRow";
import type { IXpbdLoopMotorsPair } from "./IXpbdLoopMotorsPair";
import { respondXpbdLoopMotors } from "./respondXpbdLoopMotors";
import { solveDenseSystem } from "../dense-linear-algebra/solveDenseSystem";

/**
 * Prepare the joint's block: attachment rows `du = -u`, free motor rows `dv_i +
 * mu_i / (h c_i) = s_i - v_i`, held motor rows `mu_i = fixed`.
 */
export function prepareSolveBlock(
  pair: IXpbdLoopMotorsPair,
  rows: readonly IXpbdLoopMotorRow[],
  present: readonly number[],
  h: number,
): (held: readonly (number | null)[]) => number[] | null {
  const size: number = 3 + rows.length;
  const units: number[][] = Array.from(
    { length: size },
    (_: unknown, i: number): number[] =>
      Array.from({ length: size }, (_: unknown, j: number): number =>
        j === i ? 1 : 0,
      ),
  );
  const columns: number[][] = units.map((unit: number[]): number[] =>
    respondXpbdLoopMotors(pair, rows, unit),
  );
  const free: number[][] = units.map((_: number[], i: number): number[] => {
    const row: IXpbdLoopMotorRow | undefined = i < 3 ? undefined : rows[i - 3];
    return columns.map(
      (column: number[], j: number): number =>
        column[i]! +
        (row !== undefined && j === i ? 1 / (h * row.motor.damping) : 0),
    );
  });
  const asked: number[] = units.map((_: number[], i: number): number =>
    i < 3 ? -present[i]! : rows[i - 3]!.motor.speed - present[i]!,
  );
  return (held: readonly (number | null)[]): number[] | null =>
    solveDenseSystem(
      free.map((line: number[], i: number): number[] =>
        i < 3 || held[i - 3] === null ? line : units[i]!,
      ),
      asked.map((value: number, i: number): number =>
        i < 3 ? value : (held[i - 3] ?? value),
      ),
    );
}
