import type { IStructuredRank } from "./IStructuredRank";

/**
 * Partition unknowns `[0..size-1]` into independent row/column connected components in ascending
 * column order, returning per-row first/last non-zero bounds and overflow-safe global rank scales.
 */
export function partitionRankComponents(
  size: number,
  ranks: readonly IStructuredRank[],
  invSqrtWeights: Float64Array,
  ends: Int32Array,
): IRankPartition {
  const rankCount: number = ranks.length;
  const totalRowCount: number = ends[rankCount]!;
  const parent: Int32Array = new Int32Array(size);
  // Each successful union removes one component when every column fits the parent table.
  let target: number = size === parent.length && size <= 0x80000000 ? size - 1 : -1;
  for (let c: number = 0; c < size; ++c) parent[c] = c;
  const find = (x: number): number => {
    let root: number = x;
    while (parent[root] !== root) root = parent[root]!;
    let cur: number = x;
    while (parent[cur] !== root) {
      const next: number = parent[cur]!;
      parent[cur] = root;
      cur = next;
    }
    return root;
  };
  let unionCount: number = 0;
  const unionCols = (a: number, b: number): void => {
    const ra: number = find(a);
    const rb: number = find(b);
    if (ra !== rb) {
      parent[rb] = ra;
      ++unionCount;
    }
  };

  const origFirst: Int32Array = new Int32Array(totalRowCount);
  const origLast: Int32Array = new Int32Array(totalRowCount);
  const rankScales: Float64Array = new Float64Array(rankCount);
  const lineScratch: Float64Array = new Float64Array(size);
  const lineTouched: number[] = [];

  for (let rank: number = 0; rank < rankCount; ++rank) {
    const spec: IStructuredRank = ranks[rank]!;
    const start: number = ends[rank]!;
    let maxNorm: number = 0;

    if (spec.kind === "room") {
      for (let u: number = 0; u < size; ++u) {
        const gRow: number = start + u;
        origFirst[gRow] = u;
        origLast[gRow] = u;
        const val: number = invSqrtWeights[u]!;
        if (val > maxNorm) maxNorm = val;
      }
      for (let l: number = 0; l < spec.lines.length; ++l) {
        const gRow: number = start + size + l;
        const terms = spec.lines[l]!;
        lineTouched.length = 0;
        for (let t: number = 0; t < terms.length; ++t) {
          const [u, share] = terms[t]!;
          if (target >= 0 && (typeof u !== "number" || u < 0 || u >= size || u % 1 !== 0))
            target = -1;
          if (lineScratch[u] === 0) lineTouched.push(u);
          lineScratch[u] = lineScratch[u]! + share;
        }
        let firstNz: number = size;
        let lastNz: number = -1;
        let peak: number = 0;
        for (let t: number = 0; t < lineTouched.length; ++t) {
          const u: number = lineTouched[t]!;
          const raw: number = lineScratch[u]!;
          if (raw === 0) continue;
          if (u < firstNz) firstNz = u;
          if (u > lastNz) lastNz = u;
          const absVal: number = Math.abs(raw * invSqrtWeights[u]!);
          if (absVal > peak) peak = absVal;
        }
        origFirst[gRow] = firstNz;
        origLast[gRow] = lastNz;
        if (firstNz <= lastNz && peak > 0) {
          let sumSq: number = 0;
          // `lineTouched` can name an unknown twice when its shares cancel on the way.
          for (let u: number = firstNz; u <= lastNz; ++u) {
            const raw: number = lineScratch[u]!;
            if (raw === 0) continue;
            if (u !== firstNz) unionCols(firstNz, u);
            const ratio: number = (raw * invSqrtWeights[u]!) / peak;
            sumSq += ratio * ratio;
          }
          const norm: number = peak * Math.sqrt(sumSq);
          if (norm > maxNorm) maxNorm = norm;
        }
        for (let t: number = 0; t < lineTouched.length; ++t)
          lineScratch[lineTouched[t]!] = 0;
      }
    } else {
      const shares: Float64Array | null = spec.weights;
      const rowCount: number = spec.lower.length;
      for (let row: number = 0; row < rowCount; ++row) {
        const gRow: number = start + row;
        const share: number = shares ? Math.sqrt(shares[row]!) : 1;
        const src: Float64Array =
          spec.kind === "rows" ? spec.rows[row]! : spec.matrix;
        const offset: number = spec.kind === "rows" ? 0 : size * row;
        let firstNz: number = size;
        let lastNz: number = -1;
        let peak: number = 0;
        for (let c: number = 0; c < size; ++c) {
          const raw: number = src[offset + c]!;
          if (raw === 0) continue;
          if (firstNz === size) firstNz = c;
          else if (unionCount !== target) unionCols(firstNz, c);
          lastNz = c;
          if (share !== 0) {
            const absVal: number = Math.abs(share * (raw * invSqrtWeights[c]!));
            if (absVal > peak) peak = absVal;
          }
        }
        origFirst[gRow] = firstNz;
        origLast[gRow] = lastNz;
        if (share !== 0 && peak > 0) {
          let sumSq: number = 0;
          for (let c: number = firstNz; c <= lastNz; ++c) {
            const raw: number = src[offset + c]!;
            if (raw === 0) continue;
            const ratio: number =
              (share * (raw * invSqrtWeights[c]!)) / peak;
            sumSq += ratio * ratio;
          }
          const norm: number = peak * Math.sqrt(sumSq);
          if (norm > maxNorm) maxNorm = norm;
        }
      }
    }
    rankScales[rank] = maxNorm > 0 ? 1 / maxNorm : 1;
  }

  if (unionCount === size - 1) {
    const allCols: number[] = Array.from({ length: size }, (_, c) => c);
    return {
      single: true,
      components: [allCols],
      colToComp: new Int32Array(size),
      colToLocal: Int32Array.from(allCols),
      origFirst,
      origLast,
      rankScales,
    };
  }

  const rootToComp: Map<number, number> = new Map();
  const components: number[][] = [];
  const colToComp: Int32Array = new Int32Array(size);
  const colToLocal: Int32Array = new Int32Array(size);
  for (let c: number = 0; c < size; ++c) {
    const root: number = find(c);
    let compId: number | undefined = rootToComp.get(root);
    if (compId === undefined) {
      compId = components.length;
      rootToComp.set(root, compId);
      components.push([]);
    }
    const cols: number[] = components[compId]!;
    colToComp[c] = compId;
    colToLocal[c] = cols.length;
    cols.push(c);
  }
  return {
    single: false,
    components,
    colToComp,
    colToLocal,
    origFirst,
    origLast,
    rankScales,
  };
}

interface IRankPartition {
  readonly single: boolean;
  readonly components: readonly (readonly number[])[];
  readonly colToComp: Int32Array;
  readonly colToLocal: Int32Array;
  readonly origFirst: Int32Array;
  readonly origLast: Int32Array;
  readonly rankScales: Float64Array;
}
