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
  // Only two readings of the same set of joints can bracket a point.
  // Group equal sets once. Smaller sets have their pass before a larger
  // set reads them, so no table of pairs or recursive search is needed.
  interface IGroup {
    readonly joints: ReadonlySet<string>;
    readonly times: Map<number, number>;
    first: number;
    last: number;
    firstKey: number;
    pass: number;
  }
  const groups = new Map<string, IGroup>();
  const byStatement = new Map<number, IGroup>();
  const entries = targets.map(({ second, statements }) => ({
    second,
    rows: statements.map((number) => {
      let group = byStatement.get(number);
      if (group === undefined) {
        const joints = new Set(reads.statements[number]!.may.flatMap((
          { body, coordinates },
        ) =>
          Array.from(coordinates, (coordinate) => `${body}/${coordinate}`),
        ));
        const key = [...joints].sort((a, b) => a < b ? -1 : a > b ? 1 : 0).join(",");
        group = groups.get(key);
        if (group === undefined) {
          group = { joints, times: new Map(), first: Infinity, last: -Infinity, firstKey: Infinity, pass: 0 };
          groups.set(key, group);
        }
        byStatement.set(number, group);
      }
      group.first = Math.min(group.first, second);
      group.last = Math.max(group.last, second);
      if (staging?.statements[number]?.statement.type === "keys")
        group.firstKey = Math.min(group.firstKey, second);
      group.times.set(second, 0);
      return group;
    }),
  }));
  const ordered = [...groups.values()].sort(
    (a, b) => a.joints.size - b.joints.size,
  );
  for (const outer of ordered) {
    for (const inner of ordered) {
      if (inner.joints.size >= outer.joints.size) break;
      if (inner.joints.size === 0 || !belongs(inner.joints, outer.joints))
        continue;
      for (const [second, pass] of outer.times) {
        if (
          inner.first < second &&
          (inner.last > second ||
          inner.firstKey < second) &&
          !inner.times.has(second)
        ) {
          outer.times.set(second, Math.max(pass, inner.pass + 1));
          outer.pass = Math.max(outer.pass, inner.pass + 1);
        }
      }
    }
  }
  return entries.map(({ second, rows }) =>
    rows.reduce((best, group) => Math.max(best, group.times.get(second)!), 0),
  );
}

/** Whether every joint of one point can move the other. */
function belongs(
  inner: ReadonlySet<string>,
  outer: ReadonlySet<string>,
): boolean {
  for (const joint of inner) if (!outer.has(joint)) return false;
  return true;
}
