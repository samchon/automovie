import { AutoMovieGeometryPriorityQueueOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
} from "@automovie/interface";

/**
 * The seconds that every moment lies at least after one of them, by the bounds alone.
 *
 * It is the longest way through the bounds, computed over strongly connected components
 * in topological order (Tarjan SCC + single pass on DAG components, local relaxation on
 * cyclic components). A greatest duration is a least one backwards, and a stated second is
 * an exact distance from the begin of the staging. A moment at a share lies at least at that
 * share of what is known of both. Negative infinity says that nothing is known. Bounds that
 * contradict each other end after as many rounds as there are moments, because
 * `AutoMovieKinematicsMomentTimes` reports them.
 */
export function leastDistances(
  moments: readonly IAutoMovieResolvedMoment[],
  durations: readonly IAutoMovieResolvedDuration[],
  source: number,
): Float64Array {
  return prepareLeastDistances(moments, durations)(source);
}

leastDistances.prepare = prepareLeastDistances;

/** The bounds of one staging, prepared to be asked from several moments. */
interface ILeastDistances {
  /**
   * The seconds of all moments.
   *
   * @param unsettled Is called when a distance still grows in the last round, so the bounds contradict each other.
   */
  (source: number, unsettled?: () => void): Float64Array;

  /**
   * Prepare to ask for one moment alone. Of the components only those are visited that lead to it
   * and that the source reaches, in the order of the whole row, so each answer has its bits.
   */
  towards(destination: number): (source: number) => number;
}

/** Prepare the bound graph and its Tarjan SCC decomposition once for repeated source queries. */
function prepareLeastDistances(
  moments: readonly IAutoMovieResolvedMoment[],
  durations: readonly IAutoMovieResolvedDuration[],
): ILeastDistances {
  const n: number = moments.length;
  if (n === 0)
    return Object.assign((): Float64Array => new Float64Array(0), {
      towards: () => (): number => -Infinity,
    });

  const edgeTo: number[][] = Array.from({ length: n }, (): number[] => []);
  const edgeWeight: number[][] = Array.from({ length: n }, (): number[] => []);
  const betweenDeps: number[][] = Array.from({ length: n }, (): number[] => []);
  const betweenInfo: (IAutoMovieResolvedMoment["between"] | undefined)[] = Array.from(
    { length: n },
    (): undefined => undefined,
  );
  const addEdge = (from: number, to: number, weight: number): void => {
    edgeTo[from]!.push(to);
    edgeWeight[from]!.push(weight);
  };

  for (let i: number = 0; i < durations.length; ++i) {
    const { from, to, least, most } = durations[i]!;
    if (least > -Infinity) addEdge(from, to, least);
    if (most < Infinity) addEdge(to, from, -most);
  }
  for (let moment: number = 0; moment < n; ++moment) {
    const { second, between } = moments[moment]!;
    if (second !== null) {
      addEdge(0, moment, second);
      addEdge(moment, 0, -second);
    }
    if (between !== null) {
      betweenInfo[moment] = between;
      betweenDeps[between.from]!.push(moment);
      if (between.to !== between.from) betweenDeps[between.to]!.push(moment);
    }
  }

  // Iterative Tarjan SCC over direct edges + between dependencies.
  // Output `sccs` is in reverse topological order (source SCC at highest index).
  const index: Int32Array = new Int32Array(n).fill(-1);
  const lowlink: Int32Array = new Int32Array(n);
  const onStack: Uint8Array = new Uint8Array(n);
  const tarjanStack: number[] = [];
  const sccOf: Int32Array = new Int32Array(n).fill(-1);
  const sccs: number[][] = [];
  let nextIndex: number = 0;

  const callVertex: number[] = [];
  const callPhase: number[] = [];
  const callCursor: number[] = [];
  for (let start: number = 0; start < n; ++start) {
    if (index[start] !== -1) continue;
    index[start] = nextIndex;
    lowlink[start] = nextIndex;
    ++nextIndex;
    tarjanStack.push(start);
    onStack[start] = 1;
    callVertex.push(start);
    callPhase.push(0);
    callCursor.push(0);

    while (callVertex.length > 0) {
      const top: number = callVertex.length - 1;
      const u: number = callVertex[top]!;
      const phase: number = callPhase[top]!;
      const cursor: number = callCursor[top]!;
      const list: number[] = phase === 0 ? edgeTo[u]! : betweenDeps[u]!;
      if (cursor < list.length) {
        callCursor[top] = cursor + 1;
        const v: number = list[cursor]!;
        if (index[v] === -1) {
          index[v] = nextIndex;
          lowlink[v] = nextIndex;
          ++nextIndex;
          tarjanStack.push(v);
          onStack[v] = 1;
          callVertex.push(v);
          callPhase.push(0);
          callCursor.push(0);
        } else if (onStack[v] === 1 && index[v]! < lowlink[u]!) {
          lowlink[u] = index[v]!;
        }
      } else if (phase === 0) {
        callPhase[top] = 1;
        callCursor[top] = 0;
      } else {
        callVertex.pop();
        callPhase.pop();
        callCursor.pop();
        if (callVertex.length > 0) {
          const parent: number = callVertex[callVertex.length - 1]!;
          if (lowlink[u]! < lowlink[parent]!) lowlink[parent] = lowlink[u]!;
        }
        if (lowlink[u] === index[u]) {
          const sccId: number = sccs.length;
          const comp: number[] = [];
          for (;;) {
            const w: number = tarjanStack.pop()!;
            onStack[w] = 0;
            sccOf[w] = sccId;
            comp.push(w);
            if (w === u) break;
          }
          sccs.push(comp);
        }
      }
    }
  }

  // Partition each SCC's internal cyclic edges and outgoing edges once.
  const sccCount: number = sccs.length;
  const isCycle: Uint8Array = new Uint8Array(sccCount);
  const internalFrom: number[][] = Array.from({ length: sccCount }, (): number[] => []);
  const internalTo: number[][] = Array.from({ length: sccCount }, (): number[] => []);
  const internalWeight: number[][] = Array.from({ length: sccCount }, (): number[] => []);
  const internalBetween: number[][] = Array.from({ length: sccCount }, (): number[] => []);
  const affected: number[][] = Array.from({ length: n }, (): number[] => []);
  const outgoingFrom: number[][] = Array.from({ length: sccCount }, (): number[] => []);
  const outgoingTo: number[][] = Array.from({ length: sccCount }, (): number[] => []);
  const outgoingWeight: number[][] = Array.from({ length: sccCount }, (): number[] => []);
  const outgoingBetween: number[][] = Array.from({ length: sccCount }, (): number[] => []);

  for (let c: number = 0; c < sccCount; ++c) {
    const comp: number[] = sccs[c]!;
    if (comp.length > 1) isCycle[c] = 1;
    const seenOutBetween: Set<number> = new Set();
    for (let i: number = 0; i < comp.length; ++i) {
      const u: number = comp[i]!;
      const targets: number[] = edgeTo[u]!;
      const weights: number[] = edgeWeight[u]!;
      for (let j: number = 0; j < targets.length; ++j) {
        const v: number = targets[j]!;
        const w: number = weights[j]!;
        if (sccOf[v] === c) {
          if (v === u) isCycle[c] = 1;
          affected[u]!.push(internalFrom[c]!.length);
          internalFrom[c]!.push(u);
          internalTo[c]!.push(v);
          internalWeight[c]!.push(w);
        } else {
          outgoingFrom[c]!.push(u);
          outgoingTo[c]!.push(v);
          outgoingWeight[c]!.push(w);
        }
      }
      const deps: number[] = betweenDeps[u]!;
      for (let j: number = 0; j < deps.length; ++j) {
        const m: number = deps[j]!;
        if (sccOf[m] === c) {
          if (m === u) isCycle[c] = 1;
        } else if (!seenOutBetween.has(m)) {
          seenOutBetween.add(m);
          outgoingBetween[c]!.push(m);
        }
      }
      if (betweenInfo[u] !== undefined) internalBetween[c]!.push(u);
    }
    for (const [index, moment] of internalBetween[c]!.entries()) {
      const { from, to } = betweenInfo[moment]!;
      const edge = internalFrom[c]!.length + index;
      if (sccOf[from] === c) affected[from]!.push(edge);
      if (to !== from && sccOf[to] === c) affected[to]!.push(edge);
    }
  }

  /** Settle the moments of one component against each other. */
  function relax(c: number, distances: Float64Array, unsettled?: () => void): void {
    if (isCycle[c] === 0) return;
    const inFrom: number[] = internalFrom[c]!;
    const inTo: number[] = internalTo[c]!;
    const inW: number[] = internalWeight[c]!;
    const inB: number[] = internalBetween[c]!;
    // An edge sees a changed predecessor in this sweep if it still lies
    // ahead, otherwise in the next. Preserve that order and the original
    // cap even for contradictory bounds. The first sweep visits all edges.
    const size = inFrom.length + inB.length;
    const pending = new Uint8Array(size);
    const ready = AutoMovieGeometryPriorityQueueOperations.createBinaryMinHeap<number>((a, b) => a < b);
    for (let first = 0; first < size || ready.size(); ) {
      const position = first < size ? first++ : ready.pop();
      const edge = position % size;
      pending[edge] = 0;
      const direct = edge < inFrom.length;
      const v = direct ? inTo[edge]! : inB[edge - inFrom.length]!;
      let value: number;
      if (direct) value = distances[inFrom[edge]!]! + inW[edge]!;
      else {
        const { from, to, share } = betweenInfo[v]!;
        value = (1 - share) * distances[from]! + share * distances[to]!;
      }
      // A share of 0 or 1 of an unreached end has no value and raises nothing.
      const isRaised: boolean = value > distances[v]!;
      if (!isRaised) continue;
      distances[v] = value;
      if (position >= (n - 1) * size) unsettled?.();
      for (const next of affected[v]!) {
        if (pending[next] || (position < size && next > edge)) continue;
        const at = position - edge + next + (next <= edge ? size : 0);
        if (at >= n * size) continue;
        pending[next] = 1;
        ready.push(at);
      }
    }
  }

  /** Hand the settled distances of one component on to those behind it. */
  function hand(
    { from, to, weight, between }: IOutgoing,
    distances: Float64Array,
    touch: (component: number) => void,
  ): void {
    for (let e: number = 0; e < from.length; ++e) {
      const d: number = distances[from[e]!]! + weight[e]!;
      const v: number = to[e]!;
      if (d > distances[v]!) {
        distances[v] = d;
        touch(sccOf[v]!);
      }
    }
    for (let b: number = 0; b < between.length; ++b) {
      const m: number = between[b]!;
      const { from: a, to: z, share } = betweenInfo[m]!;
      const d: number = (1 - share) * distances[a]! + share * distances[z]!;
      if (d > distances[m]!) {
        distances[m] = d;
        touch(sccOf[m]!);
      }
    }
  }

  const outgoing: readonly IOutgoing[] = sccs.map((_, c) => ({
    from: outgoingFrom[c]!, to: outgoingTo[c]!, weight: outgoingWeight[c]!, between: outgoingBetween[c]!,
  }));

  function all(source: number, unsettled?: () => void): Float64Array {
    const distances: Float64Array = new Float64Array(n).fill(-Infinity);
    if (source < 0 || source >= n) return distances;
    distances[source] = 0;
    const touched: Uint8Array = new Uint8Array(sccCount);
    const touch = (component: number): void => { touched[component] = 1; };
    const startScc: number = sccOf[source]!;
    touch(startScc);
    for (let c: number = startScc; c >= 0; --c) {
      if (touched[c] === 0) continue;
      relax(c, distances, unsettled);
      hand(outgoing[c]!, distances, touch);
    }
    return distances;
  }

  let leading: readonly (readonly number[])[] | undefined;
  let scratch: Float64Array | undefined;

  function towards(destination: number): (source: number) => number {
    if (destination < 0 || destination >= n) return (): number => -Infinity;
    leading ??= listLeading(outgoing, sccOf);
    // The walk goes on over the components that it adds, so a share brings both of its ends.
    const inside: Set<number> = new Set([sccOf[destination]!]);
    for (const c of inside) for (const before of leading[c]!) inside.add(before);
    const slice = Array.from(inside).sort((a, b) => b - a).map((component) => ({
      component,
      out: keepInside(outgoing[component]!, (moment) => inside.has(sccOf[moment]!)),
    }));
    return (source: number): number => {
      if (source < 0 || source >= n || !inside.has(sccOf[source]!)) return -Infinity;
      // Only the moments that a query reached are cleared behind it.
      scratch ??= new Float64Array(n).fill(-Infinity);
      const distances: Float64Array = scratch;
      const reached: Set<number> = new Set([sccOf[source]!]);
      distances[source] = 0;
      for (const { component, out } of slice) {
        if (!reached.has(component)) continue;
        relax(component, distances);
        hand(out, distances, (next) => { reached.add(next); });
      }
      const distance: number = distances[destination]!;
      for (const component of reached)
        for (const moment of sccs[component]!) distances[moment] = -Infinity;
      return distance;
    };
  }

  return Object.assign(all, { towards });
}

/** The bounds that lead from one component to later ones, in the order in which they were stated. */
interface IOutgoing {
  readonly from: readonly number[];
  readonly to: readonly number[];
  readonly weight: readonly number[];

  /** Moments at a share of a time that has an end in the component. */
  readonly between: readonly number[];
}

/** List the components with a bound that leads into each one. */
function listLeading(
  outgoing: readonly IOutgoing[], componentOf: Int32Array,
): readonly (readonly number[])[] {
  const leading: number[][] = outgoing.map((): number[] => []);
  outgoing.forEach(({ to, between }, component) => {
    for (const moments of [to, between])
      for (const moment of moments) {
        const list = leading[componentOf[moment]!]!;
        if (list.at(-1) !== component) list.push(component);
      }
  });
  return leading;
}

/** Keep the bounds whose later moment counts, in their order. */
function keepInside(
  { from, to, weight, between }: IOutgoing, counts: (moment: number) => boolean,
): IOutgoing {
  const kept = { from: [] as number[], to: [] as number[], weight: [] as number[] };
  for (let e: number = 0; e < to.length; ++e) {
    if (!counts(to[e]!)) continue;
    kept.from.push(from[e]!);
    kept.to.push(to[e]!);
    kept.weight.push(weight[e]!);
  }
  return { ...kept, between: between.filter(counts) };
}
