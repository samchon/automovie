import type { SourceFile } from "typescript/ast";

import { numericArguments } from "../internal/comparison/numericArguments.ts";

/** List literal changes in zero-context Git hunks with each side's line numbers. */
export function assertionNumbers(
  before: SourceFile | undefined,
  after: SourceFile | undefined,
  patch: string,
): string[] {
  const left: Map<number, string[]> = before ? numericArguments(before) : new Map();
  const right: Map<number, string[]> = after ? numericArguments(after) : new Map();
  function selection(
    values: Map<number, string[]>,
    start: string,
    count: string = "1",
  ): Array<[number, string]> {
    const result: Array<[number, string]> = [];
    const end: number = Number(start) + Number(count);
    for (let line: number = Number(start); line < end; ++line)
      for (const value of values.get(line) ?? []) result.push([line, value]);
    return result;
  }
  const result: string[] = [];
  const hunks: RegExp = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gmu;
  for (const [, from, removed, to, added] of patch.matchAll(hunks)) {
    const old: Array<[number, string]> = selection(left, from, removed);
    const next: Array<[number, string]> = selection(right, to, added);
    // Remove shared context, keeping order and repeated numbers on either side.
    let first: number = 0;
    while (first < old.length && first < next.length &&
           old[first][1] === next[first][1]) ++first;
    while (old.length > first && next.length > first &&
           old[old.length - 1][1] === next[next.length - 1][1]) {
      old.pop();
      next.pop();
    }
    for (const [sign, parts] of [["-", old], ["+", next]] as const) {
      let previous: number | undefined;
      for (let i: number = first; i < parts.length; ++i) {
        const [line, value] = parts[i];
        if (line === previous) result[result.length - 1] += " " + value;
        else result.push(`${sign}${line} ${value}`);
        previous = line;
      }
    }
  }
  return result;
}
