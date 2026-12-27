import { AutoMovieGeometryDependency } from "@automovie/geometry";
import type { IAutoMovieResolvedMoment } from "@automovie/interface";

import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentNetwork } from "./IMomentNetwork";
import type { IMomentState } from "./IMomentState";
import { giveRows } from "./giveRows";
import { heldEdges } from "./heldEdges";
import { settleTargets } from "./settleTargets";
import { shareSecond } from "./shareSecond";
import { shareWeights } from "./shareWeights";

/**
 * Move single moments by what their manner states, as far as the bounds let them.
 *
 * A moment that moves does so alone: every other one stays where it was unless a bound
 * pushes it. One at a share goes with the two moments around it. Each group of moments is
 * placed once and then stands still, so no list order changes a second.
 *
 * @param seconds Seconds that meet every bound.
 * @param giving Seconds by which the bounds gave way for them.
 */
export function shiftMoments(
  network: IMomentNetwork,
  moments: readonly IAutoMovieResolvedMoment[],
  seconds: Float64Array,
  giving: number,
): Float64Array {
  const { rows, never, floor, slack }: IMomentNetwork = network;
  const isOpen = (moment: number): boolean => network.seconds[moment] === null &&
    !never[moment];
  const open: readonly number[] = [...moments.keys()].filter(isOpen);
  if (!open.some((moment: number): boolean => moments[moment].shift !== 0))
    return seconds;

  const state: IMomentState = {
    set: Int32Array.from(seconds, (_, moment: number): number => moment),
    shift: new Float64Array(seconds.length),
    times: seconds,
  };
  const edges: readonly IMomentEdge[] = heldEdges(
    giveRows(rows, giving),
    open,
    floor,
    state,
  );
  const known: (number | null)[] = [...network.seconds];
  const place = (
    which: readonly number[],
    target: (moment: number) => number | null,
  ): void => {
    const placed: Float64Array = settleTargets(
      edges,
      known,
      known.map((second: number | null, moment: number): number | null =>
        second === null && isOpen(moment) ? target(moment) : null,
      ),
      slack,
    );
    for (const moment of which) known[moment] = placed[moment];
  };
  const stay = (moment: number): number => seconds[moment];
  const moved: readonly number[] = open.filter(
    (moment: number): boolean => moments[moment].shift !== 0,
  );
  place(moved, (moment: number): number | null =>
    moments[moment].shift === 0 ? null : seconds[moment] + moments[moment].shift,
  );

  const weightsOf = shareWeights(moments, network.seconds);
  const shares: ReadonlyMap<number, ReadonlyMap<number, number>> = new Map(open
    .filter((moment: number): boolean => moments[moment].between !== null)
    .map((moment: number): [number, ReadonlyMap<number, number>] => [moment, weightsOf(moment)]));
  if (shares.size > 0) {
    const around: ReadonlySet<number> = new Set(
      [...shares.values()].flatMap((weights): number[] => [...weights.keys()]),
    );
    place(
      open.filter(
        (moment: number): boolean => around.has(moment) && known[moment] === null,
      ),
      stay,
    );
    const placed = Float64Array.from(known, (second) => second ?? 0);
    place(
      [...shares.keys()].filter(
        (moment: number): boolean => known[moment] === null,
      ),
      (moment: number): number => {
        const weights: ReadonlyMap<number, number> | undefined = shares.get(
          moment,
        );
        return weights === undefined
          ? stay(moment)
          : shareSecond(weights, placed);
      },
    );
  }
  place(
    open.filter((moment: number): boolean => known[moment] === null),
    stay,
  );
  const candidate = seconds.map((second, moment) => known[moment] ?? second);
  if (!shares.size) return candidate;
  // A bound can have clipped a share after its parents moved. Restore the
  // equation, then take the largest feasible fraction of the displacement
  // within each connected set. A stated second never couples two moves.
  for (const [moment, weights] of shares)
    candidate[moment] =
    shareSecond(weights, candidate);
  const links: [number, number][] = [];
  for (const [moment, weights] of shares)
    for (const parent of weights.keys())
      if (isOpen(parent)) links.push([moment, parent]);
  for (const { from, to } of edges)
    if (isOpen(from) && isOpen(to)) links.push([from, to]);
  const group = AutoMovieGeometryDependency.group(seconds.length, links);
  const fractions = new Float64Array(seconds.length).fill(1);
  for (const { from, to, least } of edges) {
    const after = candidate[to]! - candidate[from]!;
    if (after >= least) continue;
    const before = seconds[to]! - seconds[from]!;
    const slot = group[isOpen(from) ? from : to]!;
    fractions[slot] =
      Math.min(fractions[slot]!, (before - least) / (before - after));
  }
  for (const moment of open) {
    const fraction = fractions[group[moment]!]!;
    if (fraction < 1)
      candidate[moment] =
        seconds[moment]! + fraction * (candidate[moment]! -
        seconds[moment]!);
  }
  for (const [moment, weights] of shares)
    candidate[moment] =
    shareSecond(weights, candidate);
  return candidate;
}
