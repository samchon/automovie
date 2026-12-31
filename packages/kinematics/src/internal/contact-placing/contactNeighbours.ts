import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { listContactSpans } from "./listContactSpans";

/**
 * A continuation needs the same two frames. An obstacle must stand on
 * the very link that an end uses as ground. Turns and numeric holds can
 * change the outlines, but not these links or the clock of a play.
 *
 * Keep possible continuations and overlapping neighbours together, even
 * transitively. The placement service still decides exact frames, planes,
 * time at a shared edge, priorities and the order of all findings.
 */
export function contactNeighbours({ staging, schedule }: Pick<ITimed, "staging" | "schedule">) {
  const groups = new Map<number, number[]>();
  const rows = new Map<string, number[]>();
  function record(key: string, number: number): void {
    const row = rows.get(key);
    if (row) row.push(number);
    else rows.set(key, [number]);
  }
  const ground = new Set<string>();
  const link = (frame: IAutoMovieResolvedFrame): string =>
    frame.type === "fixed" ? frame.body + "/" + frame.link : "derived";
  const tip = (frame: IAutoMovieResolvedFrame): boolean =>
    frame.type === "fixed" && frame.body >= 0 && frame.site >= 0 &&
      staging.bodies[frame.body]!.rig.ends.some((end) => end.site === frame.site);
  for (const [number, { frames, statement }] of staging.statements.entries()) {
    if (statement.type !== "relation") continue;
    const [a, b] = frames;
    const left = link(a!);
    const right = link(b!);
    if (a!.type === "fixed" && b!.type === "fixed") {
      record(left, number);
      if (left !== right) record(right, number);
    }
    if (!Object.values(statement.hold ?? {}).some((one) => one?.type === "rested")) continue;
    record(left + ":" + right, number);
    const under = tip(b!) ? a : tip(a!) ? b : undefined;
    if (under?.type === "fixed") ground.add(link(under));
  }
  for (const [key, relations] of rows) {
    // No time or cut need be resolved for an isolated row, or for a link
    // on which no end can stand. Placement reads its own span once.
    if (relations.length === 1 || (!key.includes(":") && !ground.has(key))) continue;
    let last: IRow | undefined;
    for (const { statement: number, from, to } of listContactSpans({ staging, schedule, pieces: [], relations })) {
      // In start order the furthest end marks the connected component.
      if (!last || last.to < from) {
        last = { number, to };
        continue;
      }
      if (last.to < to) last.to = to;
      const first = groups.get(last.number) ?? [last.number];
      const second = groups.get(number) ?? [number];
      if (first === second) continue;
      const [big, small] = first.length >= second.length ? [first, second] : [second, first];
      if (big.length === 1) groups.set(big[0]!, big);
      for (const member of small) {
        big.push(member);
        groups.set(member, big);
      }
    }
  }
  return (requested: ReadonlySet<number>): readonly number[] => {
    const reached = new Set<number[]>();
    for (const number of requested) {
      reached.add(groups.get(number) ?? [number]);
    }
    return [...reached].flat().sort((a, b) => a - b);
  };
}

interface IRow {
  readonly number: number;
  to: number;
}
