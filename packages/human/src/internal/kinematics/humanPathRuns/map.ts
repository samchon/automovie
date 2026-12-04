import type { IRuns } from "./IRuns";
import { place } from "./place";
import { identity } from "./identity";

export function map(from: IRuns, to: IRuns): (s: number) => number {
  if (from.length < 2 || from.length !== to.length)
    throw new Error("material map needs matching run ends");
  for (const runs of [from, to])
    if (!runs.every((s: number, k: number): boolean => k === 0 || s > runs[k - 1]!))
      throw new Error("material map run ends must be increasing");
  if (from.every((s: number, k: number): boolean => Object.is(s, to[k]))) return identity;
  const a: number[] = [...from];
  const b: number[] = [...to];
  return (s: number): number => {
    const { run, tau } = place(s, a);
    return b[run]! + tau * (b[run + 1]! - b[run]!);
  };
}
