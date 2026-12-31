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
 * shares lie and not the reverse. Open moments that feed a nested `between` share and
 * have a unique unambiguous equality tie inherit that affine expression so nested shares
 * stay coupled without extra rounds; moments with no nested share or with competing ties
 * remain in the difference network so multi-edge tolerance, conflict contributors and
 * priority stay intact. Reachable 1-variable and equal-opposite 2-variable preferences on
 * shares or uniquely tied moments project onto the base solve with exact proportional
 * weighting. When provisional split caps cannot settle a coupled component, an exact
 * two-phase simplex solve over the coupled original inequalities finds a feasible witness
 * or certifies true infeasibility before relaxing any original bound.
 *
 * Complexity of expression resolution is O(V + E + S) where S is the sum of distinct base
 * support sizes across expanded expressions (which can be O(D^2) for D nested midpoints
 * over D distinct base moments).
 */
export function solveShares(
  network: IMomentNetwork,
  moments: readonly IAutoMovieResolvedMoment[],
): MomentAnswer {
  const { rows, seconds, never, tolerance }: IMomentNetwork = network;
  const count: number = moments.length;
  const betweens: readonly (IAutoMovieResolvedMoment["between"])[] = moments.map(
    (moment: IAutoMovieResolvedMoment): IAutoMovieResolvedMoment["between"] => moment.between,
  );
  // Early moments are exempt from the floor, never from their share equations.
  const isOpen = (moment: number): boolean =>
    seconds[moment] === null && !never[moment];

  const initialShares: number[] = [];
  for (let moment: number = 0; moment < count; ++moment)
    if (betweens[moment] !== null && isOpen(moment)) initialShares.push(moment);
  if (initialShares.length === 0) return solveNetwork(network);

  const { shares, exprOf, wishExprOf } = resolveShareExpressions(
    count,
    betweens,
    initialShares,
    rows,
    isOpen,
    never,
  );
  const around: ReadonlySet<number> = new Set(
    [...shares].flatMap((share: number): number[] => [
      ...exprOf(share).weights.keys(),
    ]),
  );
  const beside: IMomentRow[] = rows.filter(
    ({ from, to }: IMomentRow): boolean => !shares.has(from) && !shares.has(to),
  );
  const projectedWishes: readonly IMomentRow[] = projectShareWishes(
    rows,
    seconds,
    never,
    shares,
    wishExprOf,
  );
  if (projectedWishes.length > 0) beside.push(...projectedWishes);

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
      const split: boolean = edges.some(
        ({ duration }: IMomentEdge): boolean => duration < -1 && needs[-2 - duration]!.split,
      );
      const provisionalCap: boolean = edges.some(({ duration }: IMomentEdge): boolean => {
        if (duration >= -1) return false;
        const item: IShareNeed = needs[-2 - duration]!;
        return item.split && item.row.least === -Infinity && item.row.most < Infinity;
      });
      if (provisionalCap) {
        const coupled: MomentAnswer | null = solveCoupledShares(network, moments, room);
        if (coupled !== null) return coupled;
      }
      return {
        type: "ring",
        ring: {
          ...base.ring,
          edges: edges.map((edge: IMomentEdge): IMomentEdge =>
            edge.duration < -1
              ? { ...edge, duration: -2 - needs[-2 - edge.duration]!.duration }
              : edge,
          ),
        },
        split,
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
        return around.has(moment) ? base.seconds[moment]! : null;
      },
    );
    const more: readonly IShareNeed[] = shareWays(network, known, giving).flatMap(
      (way: IShareWay): readonly IShareNeed[] => {
        const toExpr: IShareExpr = exprOf(way.to);
        const fromExpr: IShareExpr = exprOf(way.from);
        const weights: Map<number, number> = new Map(toExpr.weights);
        for (const [moment, weight] of fromExpr.weights)
          weights.set(moment, (weights.get(moment) ?? 0) - weight);
        // If no open base moment has nonzero weight, moving bases cannot resolve this way;
        // let the final difference-network solve preserve multi-edge tolerance and conflict rings.
        let hasOpenWeight: boolean = false;
        for (const [moment, weight] of weights) {
          if (weight !== 0 && seconds[moment] === null) {
            hasOpenWeight = true;
            break;
          }
        }
        if (!hasOpenWeight) return [];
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
      if (!settled) {
        const coupled: MomentAnswer | null = solveCoupledShares(network, moments, room);
        if (coupled !== null) return coupled;
      }
      const wide: number = 2 * room + giving;
      const finalKnown: (number | null)[] = [...known];
      if (!settled) {
        // When coupled inequalities proved infeasible, free any non-share base moment
        // incident to a violated row so the final difference-network solve reports the
        // exact original contradicting ring instead of silently dropping both rows.
        for (const { from, to, least, most } of rows) {
          if (known[from] === null || known[to] === null) continue;
          const span: number = known[to]! - known[from]!;
          if (span < least - tolerance - wide || span > most + tolerance + wide) {
            if (!shares.has(from) && seconds[from] === null) finalKnown[from] = null;
            if (!shares.has(to) && seconds[to] === null) finalKnown[to] = null;
          }
        }
      }
      const open: readonly IMomentRow[] = settled
        ? rows
        : rows.filter(
            ({ from, to }: IMomentRow): boolean =>
              finalKnown[from] === null || finalKnown[to] === null,
          );
      const last: MomentAnswer = solveNetwork({
        ...network,
        rows: open.map((row: IMomentRow): IMomentRow =>
          row.own
            ? row
            : { ...row, least: row.least - wide, most: row.most + wide },
        ),
        seconds: finalKnown,
        proved: true,
      });
      return last.type === "found"
        ? { ...last, settled }
        : last.type === "ring"
          ? { ...last, split: !settled && last.ring.edges.every(({ duration }) => duration < 0) }
          : last;
    }
    needs.push(...more);
  }
}

/**
 * Project wishes on shares or uniquely equality-tied moments onto base moments when
 * their affine difference reduces to 1 open base moment or 2 equal-opposite open base
 * moments, preserving exact proportional weighting (`|actual - target| / weight`).
 */
function projectShareWishes(
  rows: readonly IMomentRow[],
  seconds: readonly (number | null)[],
  never: readonly boolean[],
  shares: ReadonlySet<number>,
  wishExprOf: (moment: number) => IShareExpr | null,
): readonly IMomentRow[] {
  const s0: number = seconds[0] ?? 0;
  const projected: IMomentRow[] = [];
  for (let i: number = 0; i < rows.length; ++i) {
    const row: IMomentRow = rows[i]!;
    if (row.layer === 0 || row.weight <= 0 || never[row.from] || never[row.to]) continue;
    const fromExpr: IShareExpr | null = wishExprOf(row.from);
    const toExpr: IShareExpr | null = wishExprOf(row.to);
    // Only project when at least one endpoint resolves through a share or unique share tie
    // and the row itself was not already in `beside` with both endpoints unmodified.
    if (
      !shares.has(row.from) &&
      !shares.has(row.to) &&
      fromExpr === null &&
      toExpr === null
    )
      continue;
    const effFrom: IShareExpr = fromExpr ?? { weights: new Map([[row.from, 1]]), offset: 0 };
    const effTo: IShareExpr = toExpr ?? { weights: new Map([[row.to, 1]]), offset: 0 };
    const diff: Map<number, number> = new Map(effTo.weights);
    for (const [m, w] of effFrom.weights) diff.set(m, (diff.get(m) ?? 0) - w);
    let constant: number = effTo.offset - effFrom.offset;
    let firstVar: number = -1;
    let firstWeight: number = 0;
    let secondVar: number = -1;
    let secondWeight: number = 0;
    let tooMany: boolean = false;
    for (const [m, w] of diff) {
      if (w === 0) continue;
      const stated: number | null = seconds[m]!;
      if (stated !== null) {
        constant += w * stated;
        continue;
      }
      if (firstVar === -1) {
        firstVar = m;
        firstWeight = w;
      } else if (secondVar === -1) {
        secondVar = m;
        secondWeight = w;
      } else {
        tooMany = true;
        break;
      }
    }
    if (tooMany || firstVar === -1) continue;
    if (secondVar === -1) {
      const absW: number = Math.abs(firstWeight);
      if (absW === 0) continue;
      // Avoid duplicating a row already in `beside` on the exact same variable with unit weight.
      if (
        !shares.has(row.from) &&
        !shares.has(row.to) &&
        row.from === 0 &&
        row.to === firstVar &&
        firstWeight === 1 &&
        constant === 0
      )
        continue;
      projected.push({
        duration: -1,
        from: 0,
        to: firstVar,
        least: -Infinity,
        most: Infinity,
        own: false,
        layer: row.layer,
        wish: row.wish / absW,
        target: (row.target - constant) / firstWeight - s0,
        weight: row.weight / absW,
      });
    } else if (Math.abs(firstWeight + secondWeight) <= 1e-12 * Math.max(Math.abs(firstWeight), Math.abs(secondWeight))) {
      const [u, v, w]: readonly [number, number, number] = firstWeight < 0
        ? [firstVar, secondVar, secondWeight]
        : [secondVar, firstVar, firstWeight];
      if (w <= 0) continue;
      if (
        !shares.has(row.from) &&
        !shares.has(row.to) &&
        row.from === u &&
        row.to === v &&
        w === 1 &&
        constant === 0
      )
        continue;
      projected.push({
        duration: -1,
        from: u,
        to: v,
        least: -Infinity,
        most: Infinity,
        own: false,
        layer: row.layer,
        wish: row.wish / w,
        target: (row.target - constant) / w,
        weight: row.weight / w,
      });
    }
  }
  return projected;
}

/**
 * Expand open `between` shares and unambiguous open moments that feed a nested `between`
 * share into affine expressions over base moments. Also tracks unambiguous tied expressions
 * for wish projection without removing non-ancestor or ambiguous moments from `solveNetwork`.
 */
function resolveShareExpressions(
  count: number,
  betweens: readonly (IAutoMovieResolvedMoment["between"])[],
  initialShares: readonly number[],
  rows: readonly IMomentRow[],
  isOpen: (moment: number) => boolean,
  never: readonly boolean[],
): {
  readonly shares: ReadonlySet<number>;
  readonly exprOf: (moment: number) => IShareExpr;
  readonly wishExprOf: (moment: number) => IShareExpr | null;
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
      !never[to]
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

  // Mark which open moments are reachable from any `between` share via equality ties,
  // and separately which non-between moments actually feed a downstream `between` share.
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
    const state: Uint8Array = new Uint8Array(count);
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
          state[at] = 2;
          continue;
        }
        const one: IShareExpr | undefined = exprs[between.from];
        const other: IShareExpr | undefined = exprs[between.to];
        if (one === undefined || other === undefined) {
          if (state[at] === 1) {
            // Guard malformed self-cycle `S = between(0, S, ...)` without hanging.
            exprs[at] = { weights: new Map([[at, 1]]), offset: 0 };
            state[at] = 2;
            continue;
          }
          state[at] = 1;
          pending.push(at);
          if (other === undefined && state[between.to] !== 1) pending.push(between.to);
          if (one === undefined && state[between.from] !== 1) pending.push(between.from);
          continue;
        }
        exprs[at] = combine(one, other, between.share);
        state[at] = 2;
      }
      return exprs[moment]!;
    };
    return {
      shares,
      exprOf,
      wishExprOf: (moment: number): IShareExpr | null =>
        shares.has(moment) ? exprOf(moment) : null,
    };
  }

  // Determine which non-between moments actually feed a downstream `between` share
  // (directly or through equality ties) so only those are absorbed into `shares`.
  const feedsShare: Uint8Array = new Uint8Array(count);
  const feedQueue: number[] = [];
  for (let i: number = 0; i < initialShares.length; ++i) {
    const { from, to } = betweens[initialShares[i]!]!;
    if (inComponent[from] === 1 && betweens[from] === null && feedsShare[from] === 0) {
      feedsShare[from] = 1;
      feedQueue.push(from);
    }
    if (inComponent[to] === 1 && betweens[to] === null && feedsShare[to] === 0) {
      feedsShare[to] = 1;
      feedQueue.push(to);
    }
  }
  for (let head: number = 0; head < feedQueue.length; ++head) {
    const u: number = feedQueue[head]!;
    const edges: readonly IEqualityTie[] = ties![u]!;
    for (let i: number = 0; i < edges.length; ++i) {
      const v: number = edges[i]!.to;
      if (inComponent[v] === 1 && betweens[v] === null && feedsShare[v] === 0) {
        feedsShare[v] = 1;
        feedQueue.push(v);
      }
    }
  }

  // Flag moments incident to two conflicting parallel equality ties (same pair, different delta)
  // or conflicting paths so we never pick one arbitrary tie and discard the other.
  const ambiguous: Uint8Array = new Uint8Array(count);
  for (let moment: number = 0; moment < count; ++moment) {
    if (inComponent[moment] === 0) continue;
    const edges: IEqualityTie[] = ties![moment]!;
    if (edges.length <= 1) continue;
    edges.sort((a: IEqualityTie, b: IEqualityTie): number =>
      a.to !== b.to ? a.to - b.to : a.delta - b.delta,
    );
    for (let i: number = 1; i < edges.length; ++i) {
      if (edges[i]!.to === edges[i - 1]!.to && edges[i]!.delta !== edges[i - 1]!.delta) {
        ambiguous[moment] = 1;
        ambiguous[edges[i]!.to] = 1;
      }
    }
  }

  const children: number[][] = Array.from({ length: count }, (): number[] => []);
  const wait: Int32Array = new Int32Array(count);
  const queue: number[] = [];
  for (let i: number = 0; i < initialShares.length; ++i) {
    const moment: number = initialShares[i]!;
    const { from, to } = betweens[moment]!;
    let pendingParents: number = 0;
    const fromEligible: boolean =
      inComponent[from] === 1 &&
      (betweens[from] !== null || (feedsShare[from] === 1 && ambiguous[from] === 0));
    const toEligible: boolean =
      to !== from &&
      inComponent[to] === 1 &&
      (betweens[to] !== null || (feedsShare[to] === 1 && ambiguous[to] === 0));
    if (fromEligible) {
      ++pendingParents;
      children[from]!.push(moment);
    }
    if (toEligible) {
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
        if (
          ready[v] === 1 ||
          inComponent[v] === 0 ||
          betweens[v] !== null ||
          feedsShare[v] === 0 ||
          ambiguous[v] === 1
        )
          continue;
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

  // O(V) cursor fallback for cyclic equalities that loop back to a share's own parent:
  // release unresolved non-between anchors with share children first, then any remaining.
  const parentAnchors: number[] = [];
  const otherAnchors: number[] = [];
  for (let i: number = 0; i < componentQueue.length; ++i) {
    const moment: number = componentQueue[i]!;
    if (ready[moment] === 1 || betweens[moment] !== null) continue;
    if (children[moment]!.length > 0) parentAnchors.push(moment);
    else if (feedsShare[moment] === 1 && ambiguous[moment] === 0) otherAnchors.push(moment);
  }
  let pCursor: number = 0;
  let oCursor: number = 0;
  for (;;) {
    let pick: number = -1;
    while (pCursor < parentAnchors.length) {
      const candidate: number = parentAnchors[pCursor++]!;
      if (ready[candidate] === 0) {
        pick = candidate;
        break;
      }
    }
    if (pick === -1) {
      while (oCursor < otherAnchors.length) {
        const candidate: number = otherAnchors[oCursor++]!;
        if (ready[candidate] === 0) {
          pick = candidate;
          break;
        }
      }
    }
    if (pick === -1) break;
    exprs[pick] = { weights: new Map([[pick, 1]]), offset: 0 };
    ready[pick] = 1;
    releaseChildren(pick);
    drain();
  }
  // Ensure any malformed cyclic `between` share still gets a valid base expression.
  for (let i: number = 0; i < initialShares.length; ++i) {
    const moment: number = initialShares[i]!;
    if (ready[moment] === 0) {
      exprs[moment] = { weights: new Map([[moment, 1]]), offset: 0 };
      ready[moment] = 1;
    }
  }

  // Propagate unambiguous tied expressions to non-ancestor open moments strictly for
  // wish projection (without removing them from `solveNetwork`).
  const wishExprs: (IShareExpr | null | undefined)[] = new Array(count);
  const wishQueue: number[] = [];
  for (const s of shares) {
    wishExprs[s] = exprs[s]!;
    wishQueue.push(s);
  }
  for (let wHead: number = 0; wHead < wishQueue.length; ++wHead) {
    const u: number = wishQueue[wHead]!;
    const uExpr: IShareExpr | null | undefined = wishExprs[u];
    if (!uExpr) continue;
    const edges: readonly IEqualityTie[] = ties![u]!;
    for (let i: number = 0; i < edges.length; ++i) {
      const { to: v, delta }: IEqualityTie = edges[i]!;
      if (inComponent[v] === 0 || betweens[v] !== null || shares.has(v)) continue;
      if (ambiguous[v] === 1 || uExpr.weights.has(v)) {
        wishExprs[v] = null;
        continue;
      }
      const next: IShareExpr = { weights: uExpr.weights, offset: uExpr.offset + delta };
      const prev: IShareExpr | null | undefined = wishExprs[v];
      if (prev === undefined) {
        wishExprs[v] = next;
        wishQueue.push(v);
      } else if (prev !== null && !sameExpr(prev, next)) {
        wishExprs[v] = null;
      }
    }
  }

  return {
    shares,
    exprOf: (moment: number): IShareExpr => exprs[moment] ?? baseExpr(moment),
    wishExprOf: (moment: number): IShareExpr | null => wishExprs[moment] ?? null,
  };
}

function sameExpr(a: IShareExpr, b: IShareExpr): boolean {
  if (a.offset !== b.offset || a.weights.size !== b.weights.size) return false;
  for (const [k, w] of a.weights) if (b.weights.get(k) !== w) return false;
  return true;
}

/**
 * Solve coupled original share inequalities directly via deterministic two-phase
 * Bland's-rule simplex when provisional split caps reject or stall on a feasible schedule.
 * Returns `null` when the original inequalities are genuinely infeasible.
 */
function solveCoupledShares(
  network: IMomentNetwork,
  moments: readonly IAutoMovieResolvedMoment[],
  room: number,
): MomentAnswer | null {
  const { rows, seconds, never, floor, early, tolerance }: IMomentNetwork = network;
  const count: number = moments.length;
  const weightsOf = shareWeights(moments, seconds);

  // Identify open non-between moments in components coupled to at least one open `between` share.
  const isOpenBase = (m: number): boolean =>
    seconds[m] === null && !never[m] && moments[m]!.between === null;
  const isOpenShare = (m: number): boolean =>
    seconds[m] === null && !never[m] && moments[m]!.between !== null;

  const adj: number[][] = Array.from({ length: count }, (): number[] => []);
  const link = (a: number, b: number): void => {
    if (a !== b && !never[a] && !never[b] && seconds[a] === null && seconds[b] === null) {
      adj[a]!.push(b);
      adj[b]!.push(a);
    }
  };
  const seeds: number[] = [];
  for (let m: number = 0; m < count; ++m) {
    if (!isOpenShare(m)) continue;
    seeds.push(m);
    for (const parent of weightsOf(m).keys()) link(m, parent);
  }
  for (let i: number = 0; i < rows.length; ++i) {
    const { from, to, least, most }: IMomentRow = rows[i]!;
    if (least > -Infinity || most < Infinity) link(from, to);
  }
  const inCoupled: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < seeds.length; ++i) inCoupled[seeds[i]!] = 1;
  for (let h: number = 0; h < seeds.length; ++h) {
    const u: number = seeds[h]!;
    for (const v of adj[u]!) {
      if (inCoupled[v] === 0) {
        inCoupled[v] = 1;
        seeds.push(v);
      }
    }
  }

  const varIndex: Int32Array = new Int32Array(count).fill(-1);
  const varMoments: number[] = [];
  const varIsFree: boolean[] = [];
  const varColPos: number[] = [];
  const varColNeg: number[] = [];
  let numX: number = 0;
  for (let m: number = 0; m < count; ++m) {
    if (inCoupled[m] === 1 && isOpenBase(m)) {
      varIndex[m] = varMoments.length;
      varMoments.push(m);
      const isFree: boolean = early.has(m);
      varIsFree.push(isFree);
      varColPos.push(numX++);
      varColNeg.push(isFree ? numX++ : -1);
    }
  }
  if (varMoments.length === 0) return null;

  // Build linear inequalities `sum_j coeffs[j] * x_j >= rhs` in the shifted LP variables `x_j >= 0`.
  const ineqs: { readonly coeffs: Float64Array; readonly rhs: number }[] = [];
  const addIneq = (momentWeights: ReadonlyMap<number, number>, rhsOriginal: number): boolean => {
    const coeffs: Float64Array = new Float64Array(numX);
    let rhs: number = rhsOriginal;
    let hasVar: boolean = false;
    for (const [m, w] of momentWeights) {
      if (w === 0) continue;
      const stated: number | null = seconds[m]!;
      if (stated !== null) {
        rhs -= w * stated;
        continue;
      }
      const idx: number = varIndex[m]!;
      if (idx < 0) return false;
      hasVar = true;
      if (varIsFree[idx]!) {
        coeffs[varColPos[idx]!]! += w;
        coeffs[varColNeg[idx]!]! -= w;
      } else {
        coeffs[varColPos[idx]!]! += w;
        rhs -= w * floor;
      }
    }
    if (!hasVar) return rhs <= tolerance;
    ineqs.push({ coeffs, rhs });
    return true;
  };

  // Floor constraints on non-early open `between` shares.
  for (let m: number = 0; m < count; ++m) {
    if (inCoupled[m] === 1 && isOpenShare(m) && !early.has(m)) {
      if (!addIneq(weightsOf(m), floor)) return null;
    }
  }

  // All original rows inside the coupled component.
  for (let i: number = 0; i < rows.length; ++i) {
    const { from, to, least, most }: IMomentRow = rows[i]!;
    if (never[from] || never[to]) continue;
    if (inCoupled[from] === 0 && inCoupled[to] === 0) continue;
    const toW: ReadonlyMap<number, number> = isOpenShare(to)
      ? weightsOf(to)
      : new Map([[to, 1]]);
    const fromW: ReadonlyMap<number, number> = isOpenShare(from)
      ? weightsOf(from)
      : new Map([[from, 1]]);
    const diff: Map<number, number> = new Map(toW);
    for (const [m, w] of fromW) diff.set(m, (diff.get(m) ?? 0) - w);
    if (least > -Infinity && !addIneq(diff, least)) return null;
    if (most < Infinity) {
      const neg: Map<number, number> = new Map();
      for (const [m, w] of diff) neg.set(m, -w);
      if (!addIneq(neg, -most)) return null;
    }
  }

  const mRows: number = ineqs.length;
  if (mRows === 0) return null;

  // Assemble Two-Phase Simplex tableau:
  // columns: [x_0..x_{numX-1}, slack/surplus s_0..s_{mRows-1}, artificial a_0..a_{numArt-1}, rhs]
  const artOfRow: Int32Array = new Int32Array(mRows).fill(-1);
  let numArt: number = 0;
  for (let r: number = 0; r < mRows; ++r) {
    if (ineqs[r]!.rhs > 0) artOfRow[r] = numArt++;
  }
  const totalVars: number = numX + mRows + numArt;
  const stride: number = totalVars + 1;
  const tab: Float64Array = new Float64Array((mRows + 1) * stride);
  const basis: Int32Array = new Int32Array(mRows);

  for (let r: number = 0; r < mRows; ++r) {
    const { coeffs, rhs } = ineqs[r]!;
    const rowOff: number = r * stride;
    if (rhs <= 0) {
      // -sum(c_j x_j) + s_r = -rhs >= 0
      for (let j: number = 0; j < numX; ++j) tab[rowOff + j] = -coeffs[j]!;
      tab[rowOff + numX + r] = 1;
      tab[rowOff + totalVars] = -rhs;
      basis[r] = numX + r;
    } else {
      // sum(c_j x_j) - s_r + a_k = rhs > 0
      const artCol: number = numX + mRows + artOfRow[r]!;
      for (let j: number = 0; j < numX; ++j) tab[rowOff + j] = coeffs[j]!;
      tab[rowOff + numX + r] = -1;
      tab[rowOff + artCol] = 1;
      tab[rowOff + totalVars] = rhs;
      basis[r] = artCol;
    }
  }

  const objOff: number = mRows * stride;
  const pivot = (pRow: number, pCol: number): void => {
    const pOff: number = pRow * stride;
    const inv: number = 1 / tab[pOff + pCol]!;
    for (let j: number = 0; j <= totalVars; ++j) tab[pOff + j] = tab[pOff + j]! * inv;
    tab[pOff + pCol] = 1;
    for (let r: number = 0; r <= mRows; ++r) {
      if (r === pRow) continue;
      const rOff: number = r * stride;
      const factor: number = tab[rOff + pCol]!;
      if (factor === 0) continue;
      for (let j: number = 0; j <= totalVars; ++j)
        tab[rOff + j] = tab[rOff + j]! - factor * tab[pOff + j]!;
      tab[rOff + pCol] = 0;
    }
    basis[pRow] = pCol;
  };

  const runSimplex = (maxCol: number): boolean => {
    const maxPivots: number = 200 * (mRows + maxCol + 1);
    for (let step: number = 0; step < maxPivots; ++step) {
      let enter: number = -1;
      for (let j: number = 0; j < maxCol; ++j) {
        if (tab[objOff + j]! < -1e-11) {
          enter = j;
          break;
        }
      }
      if (enter === -1) return true;
      let leave: number = -1;
      let bestRatio: number = Infinity;
      for (let r: number = 0; r < mRows; ++r) {
        const a: number = tab[r * stride + enter]!;
        if (a <= 1e-11) continue;
        const ratio: number = tab[r * stride + totalVars]! / a;
        if (ratio < bestRatio - 1e-12) {
          bestRatio = ratio;
          leave = r;
        }
      }
      if (leave === -1) return false;
      pivot(leave, enter);
    }
    return false;
  };

  // Phase I: minimize sum of artificial variables.
  if (numArt > 0) {
    for (let k: number = 0; k < numArt; ++k) tab[objOff + numX + mRows + k] = 1;
    for (let r: number = 0; r < mRows; ++r) {
      if (artOfRow[r]! < 0) continue;
      const rOff: number = r * stride;
      for (let j: number = 0; j <= totalVars; ++j)
        tab[objOff + j] = tab[objOff + j]! - tab[rOff + j]!;
    }
    if (!runSimplex(totalVars)) return null;
    const phase1Opt: number = -tab[objOff + totalVars]!;
    // Pivots that overflow leave no comparable optimum, and that proves no plan.
    const isFeasible: boolean = phase1Opt <= room + tolerance;
    if (!isFeasible) return null;
    // Pivot out any zero-valued basic artificial variables before Phase II.
    for (let r: number = 0; r < mRows; ++r) {
      if (basis[r]! < numX + mRows) continue;
      const rOff: number = r * stride;
      for (let j: number = 0; j < numX + mRows; ++j) {
        if (Math.abs(tab[rOff + j]!) > 1e-11) {
          pivot(r, j);
          break;
        }
      }
    }
  }

  // Phase II: minimize sum of open base moments (earliest feasible solution).
  for (let j: number = 0; j <= totalVars; ++j) tab[objOff + j] = 0;
  for (let i: number = 0; i < varMoments.length; ++i) {
    tab[objOff + varColPos[i]!] = 1;
    if (varIsFree[i]!) tab[objOff + varColNeg[i]!] = -1;
  }
  for (let r: number = 0; r < mRows; ++r) {
    const bCol: number = basis[r]!;
    const c: number = bCol < numX + mRows ? tab[objOff + bCol]! : 0;
    if (c === 0) continue;
    const rOff: number = r * stride;
    for (let j: number = 0; j <= totalVars; ++j)
      tab[objOff + j] = tab[objOff + j]! - c * tab[rOff + j]!;
  }
  if (!runSimplex(numX + mRows)) return null;

  // Recover primal solution.
  const x: Float64Array = new Float64Array(numX);
  for (let r: number = 0; r < mRows; ++r) {
    const bCol: number = basis[r]!;
    if (bCol >= 0 && bCol < numX) x[bCol] = Math.max(0, tab[r * stride + totalVars]!);
  }
  const solved: Float64Array = Float64Array.from(seconds, (s) => s ?? 0);
  for (let i: number = 0; i < varMoments.length; ++i) {
    const m: number = varMoments[i]!;
    solved[m] = varIsFree[i]!
      ? x[varColPos[i]!]! - x[varColNeg[i]!]!
      : floor + x[varColPos[i]!]!;
  }
  for (let m: number = 0; m < count; ++m) {
    if (inCoupled[m] === 1 && isOpenShare(m))
      solved[m] = shareSecond(weightsOf(m), solved);
  }

  // Certify every original row touching the coupled component holds within tolerance.
  for (let i: number = 0; i < rows.length; ++i) {
    const { from, to, least, most }: IMomentRow = rows[i]!;
    if (never[from] || never[to]) continue;
    if (inCoupled[from] === 0 && inCoupled[to] === 0) continue;
    const span: number = solved[to]! - solved[from]!;
    if (span < least - tolerance || span > most + tolerance) return null;
  }

  // Freeze the solved coupled component and let solveNetwork finish any unrelated moments.
  const known: readonly (number | null)[] = seconds.map(
    (second: number | null, moment: number): number | null =>
      second !== null ? second : inCoupled[moment] === 1 ? solved[moment]! : null,
  );
  const last: MomentAnswer = solveNetwork({
    ...network,
    seconds: known,
    proved: true,
  });
  return last.type === "found" ? { ...last, settled: true } : null;
}

/** Times that the passes around the shares are stretched. */
const ROUNDS = 1;
