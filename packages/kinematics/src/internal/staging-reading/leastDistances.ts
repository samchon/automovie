import { AutoMovieGeometryPriorityQueueOperations as Queue } from "@automovie/geometry";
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

/** Prepare the bound graph and its Tarjan SCC decomposition once for repeated source queries. */
function prepareLeastDistances(
  moments: readonly IAutoMovieResolvedMoment[],
  durations: readonly IAutoMovieResolvedDuration[],
): (source: number, unsettled?: () => void) => Float64Array {
  const n: number = moments.length;
  if (n === 0) return (): Float64Array => new Float64Array(0);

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

  return (source: number, unsettled?: () => void): Float64Array => {
    const distances: Float64Array = new Float64Array(n).fill(-Infinity);
    if (source < 0 || source >= n) return distances;
    distances[source] = 0;
    const touched: Uint8Array = new Uint8Array(sccCount);
    const startScc: number = sccOf[source]!;
    touched[startScc] = 1;

    for (let c: number = startScc; c >= 0; --c) {
      if (touched[c] === 0) continue;
      if (isCycle[c] === 1) {
        const inFrom: number[] = internalFrom[c]!;
        const inTo: number[] = internalTo[c]!;
        const inW: number[] = internalWeight[c]!;
        const inB: number[] = internalBetween[c]!;
        // An edge sees a changed predecessor in this sweep if it still lies
        // ahead, otherwise in the next. Preserve that order and the original
        // cap even for contradictory bounds. The first sweep visits all edges.
        const size = inFrom.length + inB.length;
        const pending = new Uint8Array(size);
        const ready = Queue.createBinaryMinHeap<number>((a, b) => a < b);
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
          if (!(value > distances[v]!)) continue;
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
      const outFrom: number[] = outgoingFrom[c]!;
      const outTo: number[] = outgoingTo[c]!;
      const outW: number[] = outgoingWeight[c]!;
      for (let e: number = 0; e < outFrom.length; ++e) {
        const d: number = distances[outFrom[e]!]! + outW[e]!;
        const v: number = outTo[e]!;
        if (d > distances[v]!) {
          distances[v] = d;
          touched[sccOf[v]!] = 1;
        }
      }
      const outB: number[] = outgoingBetween[c]!;
      for (let b: number = 0; b < outB.length; ++b) {
        const m: number = outB[b]!;
        const between = betweenInfo[m]!;
        const d: number = (1 - between.share) * distances[between.from]! +
          between.share * distances[between.to]!;
        if (d > distances[m]!) {
          distances[m] = d;
          touched[sccOf[m]!] = 1;
        }
      }
    }
    return distances;
  };
}
