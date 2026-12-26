import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { ITarget } from "./ITarget";

/**
 * Tell in which pass each target is solved, so that an inner point goes before an outer one.
 *
 * A point is an inner one of another when everything that moves it moves the other too. Its
 * way between two targets of its own, or standing behind its last row of keys, is then known
 * when the outer point asks for a pose there. Every other target is of the first pass.
 *
 * @returns One number for each target, 0 for the first pass.
 */
export function rankTargets(
  reads: Pick<IAutoMovieResolvedReads, "statements">,
  targets: readonly Pick<ITarget, "second" | "statements">[],
  staging?: Pick<IAutoMovieResolvedStaging, "statements">,
): readonly number[] {
  // Read each target's statements array once so repeated checks stay O(N^2) with memoization.
  const entries: readonly {
    readonly second: number;
    readonly statements: readonly number[];
  }[] = targets.map(({ second, statements }) => ({ second, statements }));
  const sets: Map<number, ReadonlySet<string>> = new Map();
  const occurrences: { readonly statement: number; readonly second: number }[] = [];
  for (let i: number = 0; i < entries.length; ++i) {
    const { second, statements } = entries[i]!;
    for (let j: number = 0; j < statements.length; ++j) {
      const statement: number = statements[j]!;
      occurrences.push({ statement, second });
      if (!sets.has(statement)) {
        sets.set(
          statement,
          new Set(
            reads.statements[statement]!.may.flatMap(({ body, coordinates }) =>
              Array.from(coordinates, (coordinate) => `${body}/${coordinate}`),
            ),
          ),
        );
      }
    }
  }
  const innerCache: Map<string, boolean> = new Map();
  const isInner = (inner: number, outer: number): boolean => {
    if (inner === outer) return false;
    const key: string = `${inner}:${outer}`;
    const cached: boolean | undefined = innerCache.get(key);
    if (cached !== undefined) return cached;
    const own: ReadonlySet<string> = sets.get(inner)!;
    const whole: ReadonlySet<string> = sets.get(outer)!;
    let res: boolean = own.size > 0 && own.size < whole.size;
    if (res) {
      for (const one of own) {
        if (!whole.has(one)) {
          res = false;
          break;
        }
      }
    }
    innerCache.set(key, res);
    return res;
  };
  // Memoize by `(outer, second)` so nested levels collapse from O(3^N) to O(N^2).
  const memo: Map<string, number> = new Map();
  const rank = (outer: number, second: number): number => {
    const key: string = `${outer}@${second}`;
    const cached: number | undefined = memo.get(key);
    if (cached !== undefined) return cached;
    let hasBefore: boolean = false;
    let hasAfter: boolean = false;
    let hasAt: boolean = false;
    let hasKeyBefore: boolean = false;
    const inner: { readonly statement: number; readonly second: number }[] = [];
    for (let i: number = 0; i < occurrences.length; ++i) {
      const occ = occurrences[i]!;
      if (!isInner(occ.statement, outer)) continue;
      inner.push(occ);
      if (occ.second < second) {
        hasBefore = true;
        if (staging?.statements[occ.statement]?.statement.type === "keys")
          hasKeyBefore = true;
      } else if (occ.second > second) hasAfter = true;
      else if (occ.second === second) hasAt = true;
    }
    let result: number = 0;
    if (hasBefore && (hasAfter || hasKeyBefore) && !hasAt) {
      let best: number = 0;
      for (let i: number = 0; i < inner.length; ++i) {
        const sub: number = rank(inner[i]!.statement, inner[i]!.second);
        if (sub > best) best = sub;
      }
      result = 1 + best;
    }
    memo.set(key, result);
    return result;
  };
  return entries.map(({ second, statements }) => {
    let best: number = 0;
    for (let i: number = 0; i < statements.length; ++i) {
      const r: number = rank(statements[i]!, second);
      if (r > best) best = r;
    }
    return best;
  });
}
