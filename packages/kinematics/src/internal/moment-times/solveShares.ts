import type { IAutoMovieResolvedMoment } from "@automovie/interface";

import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentNetwork } from "./IMomentNetwork";
import type { IMomentRow } from "./IMomentRow";
import type { IShareNeed } from "./IShareNeed";
import type { IShareWay } from "./IShareWay";
import type { MomentAnswer } from "./MomentAnswer";
import { shareNeeds } from "./shareNeeds";
import { shareSecond } from "./shareSecond";
import { shareWays } from "./shareWays";
import { shareWeights } from "./shareWeights";
import { solveNetwork } from "./solveNetwork";

/** Share of the tolerance by which a way between shares may be short. */
const ROOM_SHARE = 1 / 256;

/**
 * Solve a network in which some moments lie at a fixed share between two others.
 *
 * The moments around the shares are placed first, because a pass decides where its
 * shares lie and not the reverse. What the bounds ask between shares then lengthens or
 * shortens the times around them, until every such way holds. The shares stand still in
 * the last solve, which finds all other moments. When the times do not come to rest, the last
 * ones count, and what the bounds still ask between them is left out.
 */
export function solveShares(
  network: IMomentNetwork,
  moments: readonly IAutoMovieResolvedMoment[],
): MomentAnswer {
  const { rows, seconds, never, tolerance }: IMomentNetwork = network;
  const shares: ReadonlySet<number> = new Set([...moments.keys()].filter((
    moment: number,
  ): boolean =>
    moments[moment].between !== null && seconds[moment] === null && !never[moment]));
  if (shares.size === 0) return solveNetwork(network);

  const weightsOf = (moment: number): ReadonlyMap<number, number> => shareWeights(
    moments,
    seconds,
    moment,
  );
  const around: ReadonlySet<number> = new Set(
    [...shares].flatMap((share: number): number[] => [
      ...weightsOf(share).keys(),
    ]),
  );
  const beside: readonly IMomentRow[] = rows.filter(
    ({ from, to }: IMomentRow): boolean => !shares.has(from) && !shares.has(to),
  );
  const apart: readonly boolean[] = never.map(
    (gone: boolean, moment: number): boolean => gone || shares.has(moment),
  );
  const room: number = tolerance * ROOM_SHARE;
  const needs: IShareNeed[] = [];
  for (let round: number = 0;; ++round) {
    const asked: readonly IMomentRow[] = needs.map(
      ({ row }: IShareNeed, index: number): IMomentRow => ({
        ...row,
        duration: -2 - index,
      }),
    );
    const base: MomentAnswer = solveNetwork({
      ...network,
      rows: [...beside, ...asked],
      never: apart,
    });
    if (base.type === "ring") {
      const edges: readonly IMomentEdge[] = base.ring.edges;
      return {
        type: "ring",
        ring: {
          ...base.ring,
          edges: edges.map((edge: IMomentEdge): IMomentEdge =>
            edge.duration < -1
              ? { ...edge, duration: -2 - needs[-2 - edge.duration].duration }
              : edge,
          ),
        },
        split: edges.some(
          ({ duration }: IMomentEdge): boolean => duration < -1 && needs[-2 - duration].split,
        ),
      };
    }
    if (base.type !== "found") return base;
    const { giving }: typeof base = base;
    const known: readonly (number | null)[] = seconds.map(
      (second: number | null, moment: number): number | null =>
        second !== null
          ? second
          : shares.has(moment)
            ? shareSecond(weightsOf(moment), base.seconds)
            : around.has(moment)
              ? base.seconds[moment]
              : null,
    );
    const more: readonly IShareNeed[] = shareWays(network, known, giving).flatMap(
      (way: IShareWay): readonly IShareNeed[] => {
        const weights: Map<number, number> = new Map(weightsOf(way.to));
        for (const [moment, weight] of weightsOf(way.from))
          weights.set(moment, (weights.get(moment) ?? 0) - weight);
        return shareNeeds(way, weights, known, room, giving);
      },
    );
    const settled: boolean = more.length === 0;
    if (settled || round === ROUNDS) {
      const wide: number = 2 * room + giving;
      const open: readonly IMomentRow[] = settled
        ? rows
        : rows.filter(
            ({ from, to }: IMomentRow): boolean => known[from] === null || known[to] === null,
          );
      const last: MomentAnswer = solveNetwork({
        ...network,
        rows: open.map((row: IMomentRow): IMomentRow =>
          row.own
            ? row
            : { ...row, least: row.least - wide, most: row.most + wide },
        ),
        seconds: known,
        proved: true,
      });
      return last.type === "found"
        ? { ...last, settled }
        : last.type === "ring"
          ? { ...last, split: !settled }
          : last;
    }
    needs.push(...more);
  }
}

/** Rounds after which moments at a share stay where they are, unsettled. */
const ROUNDS = 50;
