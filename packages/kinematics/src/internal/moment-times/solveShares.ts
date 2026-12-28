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
import { solveNetwork } from "./solveNetwork";

/** Share of the tolerance by which a way between shares may be short. */
const ROOM_SHARE = 1 / 256;

/** Affine expression of a moment as a weighted sum of base moments plus a fixed offset. */
interface IShareExpr {
  readonly weights: ReadonlyMap<number, number>;
  readonly offset: number;
}

/** Directed exact-equality tie `t[to] = t[from] + delta`. */
interface IEqualityTie {
  readonly to: number;
  readonly delta: number;
}

/**
 * Solve a network in which some moments lie at a fixed share between two others.
 *
 * The moments around the shares are placed first, because a pass decides where its
 * shares lie and not the reverse. Open moments tied to a share by exact equalities
 * inherit its affine expression so nested shares and downstream pass edges stay coupled
 * without extra rounds. Where the bounds ask for more or less between shares than there
 * is, one more solve lengthens or shortens the times around them in proportion. The
 * shares stand still in the last solve, which finds all other moments. What the bounds ask
 * between shares even then is left out and told.
 */
export function solveShares(
  network: IMomentNetwork,
  moments: readonly IAutoMovieResolvedMoment[],
): MomentAnswer {
  const { rows, seconds, never, early, tolerance }: IMomentNetwork = network;
  const count: number = moments.length;
  const betweens: readonly (IAutoMovieResolvedMoment["between"])[] = moments.map(
    (moment: IAutoMovieResolvedMoment): IAutoMovieResolvedMoment["between"] => moment.between,
  );
  const isOpen = (moment: number): boolean =>
    seconds[moment] === null && !never[moment] && !early.has(moment);

  const initialShares: number[] = [];
  for (let moment: number = 0; moment < count; ++moment)
    if (betweens[moment] !== null && isOpen(moment)) initialShares.push(moment);
  if (initialShares.length === 0) return solveNetwork(network);

  const { shares, exprOf } = resolveShareExpressions(
    count,
    betweens,
    initialShares,
    rows,
    isOpen,
    never,
    early,
  );
  const around: ReadonlySet<number> = new Set(
    [...shares].flatMap((share: number): number[] => [
      ...exprOf(share).weights.keys(),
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
      (second: number | null, moment: number): number | null => {
        if (second !== null) return second;
        if (shares.has(moment)) {
          const expr: IShareExpr = exprOf(moment);
          return expr.offset + shareSecond(expr.weights, base.seconds);
        }
        return around.has(moment) ? base.seconds[moment] : null;
      },
    );
    const more: readonly IShareNeed[] = shareWays(network, known, giving).flatMap(
      (way: IShareWay): readonly IShareNeed[] => {
        const toExpr: IShareExpr = exprOf(way.to);
        const fromExpr: IShareExpr = exprOf(way.from);
        const weights: Map<number, number> = new Map(toExpr.weights);
        for (const [moment, weight] of fromExpr.weights)
          weights.set(moment, (weights.get(moment) ?? 0) - weight);
        const wayOffset: number = toExpr.offset - fromExpr.offset;
        const adjusted: IShareWay = wayOffset === 0
          ? way
          : { ...way, least: way.least - wayOffset };
        const raw: readonly IShareNeed[] = shareNeeds(adjusted, weights, known, room, giving);
        if (raw.length === 0) return raw;
        const anchor: number = fromExpr.weights.keys().next().value ?? 0;
        return raw.map((item: IShareNeed): IShareNeed =>
          item.row.from === item.row.to && apart[item.row.from]
            ? { ...item, row: { ...item.row, from: anchor, to: anchor } }
            : item,
        );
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

/**
 * Expand open `between` shares and open moments tied to them by exact equalities into
 * affine expressions over base moments in O(V + E) topological order.
 */
function resolveShareExpressions(
  count: number,
  betweens: readonly (IAutoMovieResolvedMoment["between"])[],
  initialShares: readonly number[],
  rows: readonly IMomentRow[],
  isOpen: (moment: number) => boolean,
  never: readonly boolean[],
  early: ReadonlySet<number>,
): {
  readonly shares: ReadonlySet<number>;
  readonly exprOf: (moment: number) => IShareExpr;
} {
  let ties: IEqualityTie[][] | null = null;
  for (let i: number = 0; i < rows.length; ++i) {
    const { from, to, least, most }: IMomentRow = rows[i]!;
    if (
      least === most &&
      least > -Infinity &&
      most < Infinity &&
      from !== to &&
      !never[from] &&
      !never[to] &&
      !early.has(from) &&
      !early.has(to)
    ) {
      if (ties === null) ties = Array.from({ length: count }, (): IEqualityTie[] => []);
      ties[from]!.push({ to, delta: least });
      ties[to]!.push({ to: from, delta: -least });
    }
  }

  const exprs: (IShareExpr | undefined)[] = new Array(count);
  const baseExpr = (moment: number): IShareExpr => {
    let existing: IShareExpr | undefined = exprs[moment];
    if (existing === undefined) {
      existing = { weights: new Map([[moment, 1]]), offset: 0 };
      exprs[moment] = existing;
    }
    return existing;
  };
  const combine = (
    one: IShareExpr,
    other: IShareExpr,
    share: number,
  ): IShareExpr => {
    const weights: Map<number, number> = new Map();
    for (const [key, weight] of one.weights) weights.set(key, weight * (1 - share));
    for (const [key, weight] of other.weights)
      weights.set(key, (weights.get(key) ?? 0) + weight * share);
    return {
      weights,
      offset: one.offset * (1 - share) + other.offset * share,
    };
  };

  // Fast path: no exact equality touches any open share component.
  const inComponent: Uint8Array = new Uint8Array(count);
  const componentQueue: number[] = [];
  for (let i: number = 0; i < initialShares.length; ++i) {
    const moment: number = initialShares[i]!;
    inComponent[moment] = 1;
    componentQueue.push(moment);
  }
  let hasTiedOpen: boolean = false;
  if (ties !== null) {
    for (let head: number = 0; head < componentQueue.length; ++head) {
      const u: number = componentQueue[head]!;
      const edges: readonly IEqualityTie[] = ties[u]!;
      for (let i: number = 0; i < edges.length; ++i) {
        const v: number = edges[i]!.to;
        if (inComponent[v] === 0 && isOpen(v)) {
          inComponent[v] = 1;
          componentQueue.push(v);
          if (betweens[v] === null) hasTiedOpen = true;
        }
      }
    }
  }

  if (!hasTiedOpen) {
    const shares: ReadonlySet<number> = new Set(initialShares);
    const exprOf = (moment: number): IShareExpr => {
      const existing: IShareExpr | undefined = exprs[moment];
      if (existing !== undefined) return existing;
      const pending: number[] = [moment];
      while (pending.length > 0) {
        const at: number = pending.pop()!;
        if (exprs[at] !== undefined) continue;
        const between = betweens[at];
        if (between === null || !isOpen(at)) {
          exprs[at] = { weights: new Map([[at, 1]]), offset: 0 };
          continue;
        }
        const one: IShareExpr | undefined = exprs[between.from];
        const other: IShareExpr | undefined = exprs[between.to];
        if (one === undefined || other === undefined) {
          pending.push(at);
          if (other === undefined) pending.push(between.to);
          if (one === undefined) pending.push(between.from);
          continue;
        }
        exprs[at] = combine(one, other, between.share);
      }
      return exprs[moment]!;
    };
    return { shares, exprOf };
  }

  // Deterministic tie order regardless of input row order.
  for (let moment: number = 0; moment < count; ++moment) {
    if (inComponent[moment] === 1 && ties![moment]!.length > 1)
      ties![moment]!.sort((a: IEqualityTie, b: IEqualityTie): number => a.to - b.to);
  }

  const children: number[][] = Array.from({ length: count }, (): number[] => []);
  const wait: Int32Array = new Int32Array(count);
  const queue: number[] = [];
  for (let i: number = 0; i < initialShares.length; ++i) {
    const moment: number = initialShares[i]!;
    const { from, to } = betweens[moment]!;
    let pendingParents: number = 0;
    if (inComponent[from] === 1) {
      ++pendingParents;
      children[from]!.push(moment);
    }
    if (to !== from && inComponent[to] === 1) {
      ++pendingParents;
      children[to]!.push(moment);
    }
    wait[moment] = pendingParents;
    if (pendingParents === 0) queue.push(moment);
  }

  const shares: Set<number> = new Set();
  const ready: Uint8Array = new Uint8Array(count);
  const releaseChildren = (u: number): void => {
    const kids: readonly number[] = children[u]!;
    for (let i: number = 0; i < kids.length; ++i) {
      const child: number = kids[i]!;
      const left: number = wait[child]! - 1;
      wait[child] = left;
      if (left === 0) queue.push(child);
    }
  };
  let head: number = 0;
  const drain = (): void => {
    while (head < queue.length) {
      const u: number = queue[head++]!;
      if (ready[u] === 0) {
        const between = betweens[u];
        if (between === null) continue;
        const one: IShareExpr = exprs[between.from] ?? baseExpr(between.from);
        const other: IShareExpr = exprs[between.to] ?? baseExpr(between.to);
        exprs[u] = combine(one, other, between.share);
        shares.add(u);
        ready[u] = 1;
        releaseChildren(u);
      }
      if (!shares.has(u)) continue;
      const uExpr: IShareExpr = exprs[u]!;
      const edges: readonly IEqualityTie[] = ties![u]!;
      for (let i: number = 0; i < edges.length; ++i) {
        const { to: v, delta }: IEqualityTie = edges[i]!;
        if (ready[v] === 1 || inComponent[v] === 0 || betweens[v] !== null) continue;
        if (uExpr.weights.has(v)) continue;
        exprs[v] = { weights: uExpr.weights, offset: uExpr.offset + delta };
        shares.add(v);
        ready[v] = 1;
        queue.push(v);
        releaseChildren(v);
      }
    }
  };
  drain();

  // Fallback for cyclic equalities that loop back to a share's own parent:
  // release one unresolved non-between anchor as a base moment and resume.
  for (;;) {
    let pick: number = -1;
    for (let moment: number = 0; moment < count; ++moment) {
      if (inComponent[moment] === 0 || ready[moment] === 1 || betweens[moment] !== null)
        continue;
      if (pick === -1 || (children[moment]!.length > 0 && children[pick]!.length === 0))
        pick = moment;
    }
    if (pick === -1) break;
    exprs[pick] = { weights: new Map([[pick, 1]]), offset: 0 };
    ready[pick] = 1;
    releaseChildren(pick);
    drain();
  }

  return {
    shares,
    exprOf: (moment: number): IShareExpr => exprs[moment] ?? baseExpr(moment),
  };
}

/** Times that the passes around the shares are stretched. */
const ROUNDS = 1;
