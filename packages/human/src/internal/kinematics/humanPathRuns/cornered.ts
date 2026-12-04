import type { IRuns } from "./IRuns";
import type { IMap } from "./IMap";
import { rounded } from "./rounded";
import { identity } from "./identity";

export function cornered(from: IRuns, to: IRuns, halves: readonly number[]): IMap {
  const n: number = from.length - 1;
  if (n < 1 || from.length !== to.length || halves.length !== n - 1) throw new Error("cornered material map needs matching run ends and one window per interior end");
  if (from.every((s: number, k: number): boolean => Object.is(s, to[k]))) return identity;
  const moves: number[] = from.slice(1).map(
    (s: number, i: number): number => (to[i + 1]! - to[i]!) / (s - from[i]!) - 1,
  );
  if (!moves.every((g: number): boolean => g > -1)) throw new Error("cornered material map is not monotone: a run's ratio is not positive");
  function jet(s: number): [number, number, number] {
    const out: [number, number, number] = [
      s + to[0]! - from[0]! + moves[0]! * (s - from[0]!),
      1 + moves[0]!,
      0,
    ];
    for (let i: number = 1; i < n; ++i) {
      const r: [number, number, number] = rounded(
        s,
        from[i]!,
        halves[i - 1]!,
      );
      const g: number = moves[i]! - moves[i - 1]!;
      out[0] += g * r[0];
      out[1] += g * r[1];
      out[2] += g * r[2];
    }
    return out;
  }
  return Object.assign((s: number): number => jet(s)[0], { jet });
}
