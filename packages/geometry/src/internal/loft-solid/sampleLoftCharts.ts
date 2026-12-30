import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { prepareLoftCurves } from "./prepareLoftCurves";

/** Evaluate only the requested pairs. Each turn shares one column solve across all its stations. */
export function sampleLoftCharts(
  sketch: ILoftSolidSketch,
  charts: Float64Array,
): Float64Array {
  if (charts.length % 2 !== 0)
    throw new RangeError("A loft chart needs a station and a turn.");
  const positions = new Float64Array(3 * (charts.length / 2));
  if (!charts.length) return positions;
  const n: number = sketch.rows.length;
  const { tips, spill, lines, phases, sequence, owned, outline } = prepareLoftCurves(
    sketch,
  );
  const m: number = phases.length - 1;
  // Link requests by turn. Each station remembers its slot only in the
  // current column, so repeated pairs share one evaluation without a grid.
  const stations = new Map<number, {
    place: [number, number];
    column: number;
    slot: number;
  }>();
  const heads: number[] = [];
  const next = new Int32Array(charts.length / 2);
  const turns: Map<number, number> = new Map();
  const us: [number, number][] = [];
  const vs: [number, number][] = [];
  for (let k = 0; k < charts.length; k += 2) {
    const station: number = charts[k]!;
    const raw = charts[k + 1]!;
    const turn = raw === 1 ? 0 : raw;
    if (!(station >= (tips ? -1 : 0) && station <= n && turn >= 0 && turn <= 1))
      throw new RangeError("The station or turn lies outside the loft.");
    if (tips && (station === -1 || station === n)) {
      positions.set(tips[station === -1 ? 0 : 1], 3 * (k / 2));
      continue;
    }
    if (!stations.has(station)) {
      const row: number = Math.floor(station);
      stations.set(station, {
        place: [tips ? spill + 1 + row : row % n, station - row],
        column: -1,
        slot: -1,
      });
    }
    let column = turns.get(turn);
    if (column === undefined) {
      const phase: number = turn * phases[m]!;
      let lo: number = 0;
      let hi: number = m;
      while (lo + 1 < hi) {
        const mid: number = (lo + hi) >> 1;
        if (phases[mid]! <= phase) lo = mid;
        else hi = mid;
      }
      column = vs.length;
      turns.set(turn, column);
      heads.push(-1);
      vs.push([lo, (phase - phases[lo]!) / (phases[hi]! - phases[lo]!)]);
    }
    next[k / 2] = heads[column]!;
    heads[column] = k / 2;
  }
  if (!vs.length) return positions;
  const seqLen: number = sequence.length;
  const uCount: number = stations.size;
  const outlines: Float64Array[] = sequence.map(
    (_, e) => outline(e, vs, false).places,
  );
  // Reuse the same two buffers for all columns, even when the owners differ.
  const colPos: Float64Array = new Float64Array(3 * seqLen);
  const evalA: Float64Array = new Float64Array(3 * uCount);
  const evalB: Float64Array | null = lines.length > 1 ? new Float64Array(3 * uCount) : null;
  for (let col: number = 0; col < vs.length; ++col) {
    us.length = 0;
    for (let p = heads[col]!; p !== -1; p = next[p]!) {
      const station = stations.get(charts[2 * p]!)!;
      if (station.column === col) continue;
      station.column = col;
      station.slot = us.length;
      us.push(station.place);
    }
    const colBase: number = 3 * col;
    for (let e: number = 0; e < seqLen; ++e) {
      const ep: Float64Array = outlines[e]!;
      const dst: number = 3 * e;
      colPos[dst] = ep[colBase]!;
      colPos[dst + 1] = ep[colBase + 1]!;
      colPos[dst + 2] = ep[colBase + 2]!;
    }
    const [j, share]: [number, number] = vs[col]!;
    const g0: number = owned[j]!;
    const g1: number = owned[(j + 1) % m]!;
    const c0 = lines[g0]!.cubic;
    const s0 = c0.solve!(colPos, 3);
    c0.evaluate!(colPos, s0.starts, s0.ends, 3, us, evalA);
    if (g0 !== g1) {
      const c1 = lines[g1]!.cubic;
      const s1 = c1.solve!(colPos, 3);
      c1.evaluate!(colPos, s1.starts, s1.ends, 3, us, evalB!);
      const passed: number = share * share * (3 - 2 * share);
      for (let i: number = 0; i < 3 * us.length; ++i)
        evalA[i] = evalA[i]! + passed * (evalB![i]! - evalA[i]!);
    }
    for (let p = heads[col]!; p !== -1; p = next[p]!) {
      const src = 3 * stations.get(charts[2 * p]!)!.slot;
      positions[3 * p] = evalA[src]!;
      positions[3 * p + 1] = evalA[src + 1]!;
      positions[3 * p + 2] = evalA[src + 2]!;
    }
  }
  return positions;
}
