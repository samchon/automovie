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
  const along = lines.map(({ cubic }) => cubic.weigh(us, false).value);
  const outlines: Float64Array[] = sequence.map(
    (_, e) => outline(e, vs, false).places,
  );
  for (let k = 0; k < charts.length; k += 2) {
    const row: number | undefined = stations.get(charts[k]!);
    if (row === undefined) continue;
    const column: number = turns.get(charts[k + 1]!)!;
    const [j, share] = vs[column]!;
    const left: Float64Array = along[owned[j]!]![row]!;
    const right: Float64Array = along[owned[(j + 1) % m]!]![row]!;
    const passed: number = share * share * (3 - 2 * share);
    for (let a = 0; a < 3; ++a) {
      let one: number = 0;
      let other: number = 0;
      for (let e = 0; e < outlines.length; ++e) {
        const p: number = outlines[e]![3 * column + a]!;
        one += left[e]! * p;
        if (right !== left) other += right[e]! * p;
      }
      positions[3 * (k /
        2) +
        a] =
        right === left ? one : one + passed * (other - one);
    }
  }
  return positions;
}
