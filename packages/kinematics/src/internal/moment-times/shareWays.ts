import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentNetwork } from "./IMomentNetwork";
import type { IShareWay } from "./IShareWay";
import { boundEdges } from "./boundEdges";
import { giveRows } from "./giveRows";

/**
 * The longest way between every two known moments over the open ones between them.
 *
 * @param known Second of each moment that the bounds between the shares and around them
 *   gave, `null` for one that is still open.
 * @param giving Seconds by which the bounds gave way there.
 */
export function shareWays(
  { rows, seconds, never, floor, early, slack }: IMomentNetwork,
  known: readonly (number | null)[],
  giving: number,
): readonly IShareWay[] {
  const leaving: IMomentEdge[][] = known.map((): IMomentEdge[] => []);
  const edges: readonly IMomentEdge[] = boundEdges(
    giveRows(rows, giving),
    [...seconds.keys()].filter(
      (moment: number): boolean => seconds[moment] === null && !never[moment] && !early.has(moment),
    ),
    floor,
    {
      set: Int32Array.from(known, (_, moment: number): number => moment),
      shift: new Float64Array(known.length),
      times: new Float64Array(known.length),
    },
    false,
  );
  for (const edge of edges) leaving[edge.from].push(edge);
  const ways: IShareWay[] = [];
  known.forEach((second: number | null, from: number): void => {
    if (second === null) return;
    const through: Map<number, IShareWay> = new Map([
      [from, { from, to: from, least: 0, duration: -1 }],
    ]);
    const found: Map<number, IShareWay> = new Map();
    const open: number[] = [from];
    for (const at of open) {
      const way: IShareWay = through.get(at) as IShareWay;
      for (const { to, least, duration } of leaving[at]) {
        const reached: Map<number, IShareWay> = known[to] === null
          ? through
          : found;
        const sum: number = way.least + least;
        if (sum <= (reached.get(to)?.least ?? -Infinity) + slack) continue;
        reached.set(to, {
          from,
          to,
          least: sum,
          duration: way.duration < 0 ? duration : way.duration,
        });
        if (known[to] === null) open.push(to);
      }
    }
    ways.push(...found.values());
  });
  return ways;
}
