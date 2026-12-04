import { turn } from "./turn";

/*
 * One unwrapped branch under the original increasing/decreasing winding.
 */
export function unwrapHumanRootPhases(values: readonly number[], what: string): number[] {
  const result: number[] = [values[0]!];
  for (let k: number = 1; k < values.length; k++) {
    const d: number = values[k]! - values[k - 1]!;
    result.push(result[k - 1]! + d - turn * Math.round(d / turn));
  }
  if (!result.every((value: number): boolean => Math.abs(value) !== Infinity)) throw new Error(what + " overflowed");
  return result;
}
