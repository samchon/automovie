import { AutoMovieGeometryRandom } from "@automovie/geometry";
import { HUMAN_LASH_SMOOTHING } from "./HUMAN_LASH_SMOOTHING";
import { HUMAN_LASH_WALL_REACH } from "./HUMAN_LASH_WALL_REACH";
import type { IHumanLashDiagnostic } from "./IHumanLashDiagnostic";
import type { IHumanLashLaw } from "./IHumanLashLaw";
import type { IHumanLashMargin } from "./IHumanLashMargin";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashRow } from "./IHumanLashRow";
import { readHumanLashFrame } from "./readHumanLashFrame";
import { readHumanLashTangent } from "./readHumanLashTangent";

/**
 * Place one lid's lashes on its rest margin.
 *
 * The lash-bearing span is the ciliary line between the canthal exclusions,
 * narrowed to the longest run of vertices whose margin is at least the law's
 * least depth deep. Density falls from the law's value at the middle of the
 * span to its corner fraction at both ends as `c + (1 - c) sin(pi u)`, so the
 * count over the span is `density S (c + 2 (1 - c) / pi)`, rounded down. Root
 * `i` takes the arc where the cumulative count reaches `i + 1/2` plus its
 * jitter, which keeps the medial-to-lateral order.
 *
 * Every per-lash variation reads a Philox4x32-10 block counted by side, lid,
 * order and channel, so a lash keeps its values whatever else is generated.
 * Length follows a sine-squared profile rising from the law's shortest
 * fraction at both ends to one at its peak, less the lash's spread; the row
 * is then scaled so its longest lash is exactly `longest` times the row's
 * length ratio.
 *
 * @param margin The lid's recovered margin.
 * @param positions Rest skin positions, metres.
 * @param law The lash law.
 * @param longest Authored longest upper lash, metres.
 * @param diagnostics Receives the located fault when the row cannot exist.
 * @returns The row, or null after appending its fault.
 */
export function prepareHumanLashRow(
  margin: IHumanLashMargin,
  positions: ArrayLike<number>,
  law: IHumanLashLaw,
  longest: number,
  diagnostics: IHumanLashDiagnostic[],
): IHumanLashRow | null {
  const { side, row, anterior, arc, posterior, wall, skin }: IHumanLashMargin = margin;
  const rule: IHumanLashLaw.IRow = law[row];
  const path: string = `$skin.eyelid.${side}.${row}`;
  function fault(vertex: number | null, reason: string): null {
    diagnostics.push({ side, row, path, vertex, reason });
    return null;
  }
  const count: number = anterior.length;
  const total: number = arc[count - 1]!;
  const frame: Float64Array = new Float64Array(12);
  function stencil(edge: number): [number, number, number, number] {
    let before: number = Math.max(0, edge - 1);
    let after: number = Math.min(count - 1, edge + 2);
    // A cut margin steps between vertices, so its direction shows only over a
    // stretch longer than the steps.
    if (wall !== undefined) {
      while (before > 0 && arc[edge]! - arc[before]! < HUMAN_LASH_SMOOTHING) --before;
      while (after < count - 1 && arc[after]! - arc[edge + 1]! < HUMAN_LASH_SMOOTHING) ++after;
    }
    return [anterior[before]!, anterior[edge]!, anterior[edge + 1]!, anterior[after]!];
  }
  const segments: ArrayLike<number> = wall ?? posterior;
  const stride: number = wall === undefined ? 1 : 2;
  const least: number = wall === undefined ? 0 : HUMAN_LASH_WALL_REACH;
  // The point in the plane normal to the margin through the root, nearest the
  // root: the opposite end of the margin's column, or the pocket's wall where
  // it has left the steps of a cut margin behind.
  function opposite(): [number, number] | null {
    let best: number = Infinity;
    let found: [number, number] | null = null;
    for (let j: number = 0; j + 1 < segments.length; j += stride) {
      const a: number = 3 * segments[j]!;
      const b: number = 3 * segments[j + 1]!;
      let from: number = 0;
      let to: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        from += (positions[a + k]! - frame[k]!) * frame[3 + k]!;
        to += (positions[b + k]! - frame[k]!) * frame[3 + k]!;
      }
      if (from === to || from * to > 0) continue;
      const v: number = from / (from - to);
      const distance: number = Math.hypot(
        positions[a]! + v * (positions[b]! - positions[a]!) - frame[0]!,
        positions[a + 1]! + v * (positions[b + 1]! - positions[a + 1]!) - frame[1]!,
        positions[a + 2]! + v * (positions[b + 2]! - positions[a + 2]!) - frame[2]!,
      );
      if (distance >= least && distance < best) {
        best = distance;
        found = [j, v];
      }
    }
    return found;
  }
  // The lid's front edge in the plane normal to the margin through the root:
  // the skin that lies furthest out of the lid and into the fissure at once.
  function edgeOf(away: 1 | -1): Pick<IHumanLashRoot, "front" | "frontWeight"> {
    let best: number = 0;
    let found: Pick<IHumanLashRoot, "front" | "frontWeight"> = {};
    if (skin === undefined) return found;
    for (let j: number = 0; j < skin.length; j += 2) {
      const a: number = 3 * skin[j]!;
      const b: number = 3 * skin[j + 1]!;
      let from: number = 0;
      let to: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        from += (positions[a + k]! - frame[k]!) * frame[3 + k]!;
        to += (positions[b + k]! - frame[k]!) * frame[3 + k]!;
      }
      if (from === to || from * to > 0) continue;
      const v: number = from / (from - to);
      let square: number = 0;
      let out: number = 0;
      let aside: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const delta: number = positions[a + k]! + v * (positions[b + k]! - positions[a + k]!) - frame[k]!;
        square += delta * delta;
        out += delta * away * frame[6 + k]!;
        aside += delta * frame[9 + k]!;
      }
      // Skin past the line lies over the lid or the nose, not on the edge.
      if (aside <= 0 && out - aside > best && square <= THICKEST * THICKEST) {
        best = out - aside;
        found = { front: [skin[j]!, skin[j + 1]!], frontWeight: v };
      }
    }
    return found;
  }
  // Margin depth at each ciliary vertex.
  const deep: boolean[] = [];
  for (let k: number = 0; k < count; ++k) {
    const edge: number = Math.min(k, count - 2);
    const weight: number = k - edge;
    if (!readHumanLashTangent(positions, stencil(edge), weight, frame)) {
      deep.push(false);
      continue;
    }
    const column: [number, number] | null = opposite();
    deep.push(column !== null && readHumanLashFrame(positions, {
      edge: stencil(edge), weight,
      posterior: [segments[column[0]]!, segments[column[0] + 1]!],
      posteriorWeight: column[1], away: 1,
    }, frame) >= law.minimumShelfDepth);
  }
  const low: number = rule.medialExclusion;
  const high: number = total - rule.lateralExclusion;
  let start: number = 0;
  let end: number = 0;
  for (let k: number = 0; k < count;) {
    if (!deep[k]) {
      ++k;
      continue;
    }
    let last: number = k;
    while (last + 1 < count && deep[last + 1]) ++last;
    const from: number = Math.max(low, arc[k]!);
    const to: number = Math.min(high, arc[last]!);
    if (to - from > end - start) {
      start = from;
      end = to;
    }
    k = last + 1;
  }
  const span: number = end - start;
  if (span <= 0)
    return fault(null, "no lash-bearing margin lies between the canthal exclusions");
  const corner: number = rule.cornerDensity;
  // G(u), the cumulative density over the span as a fraction of the middle's.
  const whole: number = corner + 2 * (1 - corner) / Math.PI;
  const lashes: number = Math.floor(rule.density * span * whole);
  if (lashes < 1)
    return fault(null, "the lash-bearing margin is too short for one lash");
  const sideWord: number = side === "left" ? 0 : 1;
  const rowWord: number = row === "upper" ? 0 : 1;
  const roots: IHumanLashRoot[] = [];
  const nominal: number[] = [];
  for (let order: number = 0; order < lashes; ++order) {
    const block: [number, number, number, number] = AutoMovieGeometryRandom.philox4x32(
      [order, rowWord, sideWord, 0],
      KEY,
    );
    const h0: number = block[0] / UNIT;
    const h1: number = block[1] / UNIT;
    const h2: number = block[2] / UNIT;
    const h3: number = block[3] / UNIT;
    const h4: number = AutoMovieGeometryRandom.philox4x32([order, rowWord, sideWord, 1], KEY)[0] /
      UNIT;
    const u: number = invert(
      (order + 0.5 + rule.jitter * (2 * h0 - 1)) / lashes * whole,
    );
    const s: number = start + u * span;
    // The edge whose rest interval holds s; zero-length edges hold nothing.
    let lo: number = 0;
    let hi: number = count - 1;
    while (hi - lo > 1) {
      const mid: number = (lo + hi) >> 1;
      if (arc[mid]! <= s) lo = mid;
      else hi = mid;
    }
    while (lo > 0 && arc[lo + 1] === arc[lo]) --lo;
    while (lo + 2 < count && arc[lo + 1] === arc[lo]) ++lo;
    const extent: number = arc[lo + 1]! - arc[lo]!;
    const weight: number = Math.min(1, Math.max(0, (s - arc[lo]!) / extent));
    const edge: [number, number, number, number] = stencil(lo);
    if (!readHumanLashTangent(positions, edge, weight, frame))
      return fault(edge[1], "the ciliary line has no tangent at a root");
    const column: [number, number] | null = opposite();
    if (column === null)
      return fault(edge[1], "no posterior margin lies opposite a root");
    const binding: Pick<IHumanLashRoot, "edge" | "weight" | "posterior" | "posteriorWeight" | "away" | "wall"> = {
      edge,
      weight,
      posterior: [segments[column[0]]!, segments[column[0] + 1]!],
      posteriorWeight: column[1],
      away: 1,
      ...(wall === undefined ? {} : { wall: true }),
    };
    if (readHumanLashFrame(positions, binding, frame) <= 0)
      return fault(edge[1], "the margin has no depth at a root");
    // At rest the upper lid's away axis points up and the lower lid's down.
    // The wall gives that axis itself, and the lash leaves it forwards.
    const rise: number = wall === undefined ? frame[10]! : frame[6]!;
    if (rise === 0)
      return fault(edge[1], "the margin frame does not separate the lids at a root");
    const away: 1 | -1 = (rise > 0) === (wall !== undefined ||row === "upper") ? 1 : -1;
    nominal.push(
      (rule.shortest + (1 - rule.shortest) * bump(u, rule.peak)) * (1 - rule.lengthSpread * h1),
    );
    roots.push({
      side,
      row,
      order,
      arc: s,
      edge,
      weight,
      shelf: margin.shelf[3 * lo + 2]!,
      posterior: binding.posterior,
      posteriorWeight: binding.posteriorWeight,
      ...(wall === undefined ? {} : { wall: true, ...edgeOf(away) }),
      away,
      length: 0,
      lift: rule.lift + rule.liftSpread * (2 * h2 - 1),
      curl: rule.curl + rule.curlSpread * (2 * h3 - 1),
      // Subtle high-frequency micro-clumping ripple (SamG-Coder/HumanGenProc@63a1591eea,
      // crates/procedural/src/brows.rs:106-112, MIT) breaks picket-fence uniformity
      // while staying exact zero whenever rule.fan === 0.
      fan:
        rule.fan * (2 * u - 1) +
        rule.fanSpread * (2 * h4 - 1) +
        (rule.fan > 0 ? 0.08 * Math.sin(51 * u) : 0),
      radius: rule.diameter / 2,
    });
  }
  const target: number = rule.lengthRatio * longest;
  const peak: number = Math.max(...nominal);
  const tallest: number = nominal.indexOf(peak);
  roots.forEach((root: IHumanLashRoot, index: number): void => {
    root.length = index === tallest ? target : target * (nominal[index]! / peak);
  });
  const middle: number = total / 2;
  return {
    side,
    row,
    law: rule,
    margin: total,
    span: [start, end],
    central: roots.filter((root: IHumanLashRoot): boolean => Math.abs(root.arc - middle) <= 0.001).length,
    longest: target,
    roots,
  };

  // The span fraction where the cumulative density reaches `value`.
  // Newton's method on the increasing G, kept inside a shrinking bracket.
  function invert(value: number): number {
    let below: number = 0;
    let above: number = 1;
    let u: number = value / whole;
    for (let step: number = 0; step < 64; ++step) {
      const error: number = corner * u + (1 -
        corner) * (1 -
        Math.cos(Math.PI * u)) / Math.PI -
        value;
      if (error > 0) above = u;
      else below = u;
      let next: number = u -
        error / (corner +
        (1 -
        corner) * Math.sin(Math.PI * u));
      if (next <= below || next >= above) next = (below + above) / 2;
      if (Math.abs(next - u) <= 1e-15) return next;
      u = next;
    }
    return u;
  }
}

/** ESTIMATE: furthest a lid's front edge lies from its back one, metres. */
const THICKEST: number = 2 * HUMAN_LASH_WALL_REACH;

/** Philox key words, the ASCII of "lash" and "root". */
const KEY: readonly [number, number] = [0x6c617368, 0x726f6f74];

/** One past the largest unsigned 32-bit word. */
const UNIT: number = 4294967296;

/** Sine-squared rise from zero at both ends of [0, 1] to one at `peak`. */
function bump(u: number, peak: number): number {
  const s: number = u <= peak
    ? Math.sin((Math.PI * u) / (2 * peak))
    : Math.sin((Math.PI * (1 - u)) / (2 * (1 - peak)));
  return s * s;
}
