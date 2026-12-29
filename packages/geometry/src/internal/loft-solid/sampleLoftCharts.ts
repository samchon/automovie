import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { prepareLoftCurves } from "./prepareLoftCurves";

/** Evaluate only the requested pairs. A row of weights or a column of outline points serves every occurrence. */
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
  const stations: Map<number, number> = new Map();
  const turns: Map<number, number> = new Map();
  const us: [number, number][] = [];
  const vs: [number, number][] = [];
  for (let k = 0; k < charts.length; k += 2) {
    const station: number = charts[k]!;
    const turn: number = charts[k + 1]!;
    if (!(station >= (tips ? -1 : 0) && station <= n && turn >= 0 && turn <= 1))
      throw new RangeError("The station or turn lies outside the loft.");
    if (tips && (station === -1 || station === n)) {
      positions.set(tips[station === -1 ? 0 : 1], 3 * (k / 2));
      continue;
    }
    if (!stations.has(station)) {
      const row: number = Math.floor(station);
      stations.set(station, us.length);
      us.push([tips ? spill + 1 + row : row % n, station - row]);
    }
    if (!turns.has(turn)) {
      const phase: number = (turn === 1 ? 0 : turn) * phases[m]!;
      let lo: number = 0;
      let hi: number = m;
      while (lo + 1 < hi) {
        const mid: number = (lo + hi) >> 1;
        if (phases[mid]! <= phase) lo = mid;
        else hi = mid;
      }
      turns.set(turn, vs.length);
      vs.push([lo, (phase - phases[lo]!) / (phases[hi]! - phases[lo]!)]);
    }
  }
  if (!us.length) return positions;
  const seqLen: number = sequence.length;
  const uCount: number = us.length;
  const outlines: Float64Array[] = sequence.map(
    (_, e) => outline(e, vs, false).places,
  );
  // Solve each requested unique column once with its <= 2 owning line groups in O(seqLen + uCount).
  const colPos: Float64Array = new Float64Array(3 * seqLen);
  const solvedCols: Float64Array[] = new Array<Float64Array>(vs.length);
  const evalA: Float64Array = new Float64Array(3 * uCount);
  const evalB: Float64Array | null = lines.length > 1 ? new Float64Array(3 * uCount) : null;
  for (let col: number = 0; col < vs.length; ++col) {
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
    const out: Float64Array = new Float64Array(3 * uCount);
    if (g0 === g1) {
      c0.evaluate!(colPos, s0.starts, s0.ends, 3, us, out);
    } else {
      c0.evaluate!(colPos, s0.starts, s0.ends, 3, us, evalA);
      const c1 = lines[g1]!.cubic;
      const s1 = c1.solve!(colPos, 3);
      c1.evaluate!(colPos, s1.starts, s1.ends, 3, us, evalB!);
      const passed: number = share * share * (3 - 2 * share);
      for (let i: number = 0; i < out.length; ++i) {
        out[i] = evalA[i]! + passed * (evalB![i]! - evalA[i]!);
      }
    }
    solvedCols[col] = out;
  }
  for (let k = 0; k < charts.length; k += 2) {
    const row: number | undefined = stations.get(charts[k]!);
    if (row === undefined) continue;
    const column: number = turns.get(charts[k + 1]!)!;
    const colOut: Float64Array = solvedCols[column]!;
    const src: number = 3 * row;
    const dst: number = 3 * (k / 2);
    positions[dst] = colOut[src]!;
    positions[dst + 1] = colOut[src + 1]!;
    positions[dst + 2] = colOut[src + 2]!;
  }
  return positions;
}
