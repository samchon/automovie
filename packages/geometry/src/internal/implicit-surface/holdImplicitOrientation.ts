import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { prepareSeamWeld } from "../mesh-topology/prepareSeamWeld";
import { squareOf } from "../scalar-arithmetic/squareOf";

/**
 * Hold a push back where it would turn a face over, including at a join.
 *
 * Smith, Bijective Parameterization with Free Boundaries (2015), §3.4.
 * Project each moving triangle onto its original posed plane. With edges
 * u, v, edge displacements p, q and n = u × v, the signed area is
 * proportional to n · ((u + t p) × (v + t q)) = c + b t + a t². Hold the
 * triangle at `FIRST` of the way to the first singularity, where Smith goes 0.8. Own: an area that
 * would grow back, a > 0, does not count. The singularity would vanish at once where the area only
 * just misses zero, and the hold with it. What counts lies below the area, so a held face has area.
 *
 * Own: one scale for a whole region would let a single face hold back every
 * contact of that region, and all of them would jump as that face comes and
 * goes. So two rules hold the push where it fails, in this order.
 *
 * Neighbours that are pushed apart by nearly the distance between them meet a
 * partner that pushes them opposite ways. Both are scaled down, and the hold
 * fades with the distance at rest. The change of scale alone can add at
 * most `FADE` times that distance to the difference between two pushes.
 *
 * A thin face turns over although its corners move almost alike. What they
 * share turns nothing, so only their difference is taken back.
 *
 * Holding one face can turn another, so both rules repeat. A face that still
 * turns is scaled down with its surroundings like the neighbours above, and a
 * common step ends the rare case that is left. That step is below the first turn of every face of
 * its patch, so no face is turned over at the end, whatever the shares are.
 *
 * @param rest Rest positions, whose distances a pose does not change.
 * @param positions Posed positions before the push.
 * @param triangles The triangles of the posed regions.
 * @param offsets Where each vertex's displacement starts in `shifts`, zero for
 * one that stays.
 * @param shifts The displacements, changed in place. The first triple is zero.
 * @param moved Vertices with a displacement, if already collected.
 */
export function holdImplicitOrientation(
  rest: ArrayLike<number>,
  positions: ArrayLike<number>,
  triangles: ArrayLike<number>,
  offsets: Int32Array,
  shifts: number[],
  moved?: readonly number[],
): void {
  // A push stays on its vertices through all rounds, so only they and the faces at them are
  // visited after this.
  const pushed: readonly number[] = moved ?? Array.from(offsets.keys()).filter((v) => offsets[v] !== 0);
  /** Where each face with a pushed corner starts in `triangles`. */
  const faces: number[] = [];
  for (let t: number = 0; t < triangles.length; t += 3)
    if ((offsets[triangles[t]!]! | offsets[triangles[t + 1]!]! | offsets[triangles[t + 2]!]!) !== 0)
      faces.push(t);
  // Deduplicate undirected pushed edges once so interior edges are not weighed
  // or held twice across strain rounds (G1).
  const vertexStride: number = offsets.length;
  const seenEdges: Set<number> = new Set();
  const edgePairs: number[] = [];
  for (const t of faces) {
    for (let e: number = 0; e < 3; ++e) {
      const i: number = triangles[t + e]!;
      const j: number = triangles[t + ((e + 1) % 3)]!;
      if ((offsets[i]! | offsets[j]!) === 0) continue;
      const lo: number = i < j ? i : j;
      const hi: number = i < j ? j : i;
      const key: number = lo * vertexStride + hi;
      if (seenEdges.has(key)) continue;
      seenEdges.add(key);
      edgePairs.push(lo, hi);
    }
  }
  let longest: number = 0;
  for (let o: number = 3; o < shifts.length; o += 3)
    longest = Math.max(longest, Math.sqrt(squareAt(o)));
  /** Five numbers per hold: its scale, its middle and its reach. */
  const holds: number[] = [];
  // Order pushed vertices by rest X once for exact 1D sweep culling in `fade`.
  const pushedByX: number[] = Array.from(pushed).sort((a, b) => rest[3 * a]! - rest[3 * b]!);

  for (let round: number = 0; round < STRAIN_ROUNDS; ++round) {
    holdNeighbours(round === 0 ? FIRST : LATER);
    if (holds.length === 0) break;
    fade();
  }
  for (let round: number = 0; round < FACE_ROUNDS; ++round)
    if (!straighten(round === 0 ? FIRST : LATER)) return;
  for (let round: number = 0; round < LAST_ROUNDS; ++round) {
    holdFaces();
    if (holds.length === 0) return;
    if (round < LAST_ROUNDS - 1) fade();
    else holdPatches();
  }

  /** Collect the neighbours that are pushed apart by too much of their distance. */
  function holdNeighbours(share: number): void {
    holds.length = 0;
    for (let e: number = 0; e < edgePairs.length; e += 2) {
      const i: number = edgePairs[e]!;
      const j: number = edgePairs[e + 1]!;
      const r: number = offsets[i]!;
      const s: number = offsets[j]!;
      const x: number = (rest[3 * i]! + rest[3 * j]!) / 2;
      const y: number = (rest[3 * i + 1]! + rest[3 * j + 1]!) / 2;
      const z: number = (rest[3 * i + 2]! + rest[3 * j + 2]!) / 2;
      const reach: number = away(i, x, y, z);
      const most: number = 2 * share * reach;
      const apart: number = hypotBinary64(
        shifts[r]! - shifts[s]!,
        shifts[r + 1]! - shifts[s + 1]!,
        shifts[r + 2]! - shifts[s + 2]!,
      );
      if (apart > most && most > 0) holds.push(most / apart, x, y, z, reach);
    }
  }

  /**
   * Take back what the corners of each turning face move apart, and tell
   * whether there was one. They close on a mean that leans to the least pushed
   * corner, up to one that stays, so that no corner takes the lead at once.
   */
  function straighten(margin: number): boolean {
    let turned: boolean = false;
    for (const t of faces) {
      const held: number = margin * turnOf(t);
      if (held >= 1) continue;
      turned = true;
      const r: number = offsets[triangles[t]!]!;
      const s: number = offsets[triangles[t + 1]!]!;
      const w: number = offsets[triangles[t + 2]!]!;
      const a: number = squareAt(r);
      const b: number = squareAt(s);
      const c: number = squareAt(w);
      const least: number = Math.min(a, b, c);
      const wa: number = a === least ? 1 : least / a;
      const wb: number = b === least ? 1 : least / b;
      const wc: number = c === least ? 1 : least / c;
      for (let k: number = 0; k < 3; ++k) {
        const mean: number =
          (wa * shifts[r +
            k]! +
            wb * shifts[s +
            k]! +
            wc * shifts[w +
            k]!) /
            (wa +
            wb +
            wc);
        if (r !== 0) shifts[r + k] = mean + held * (shifts[r + k]! - mean);
        if (s !== 0) shifts[s + k] = mean + held * (shifts[s + k]! - mean);
        if (w !== 0) shifts[w + k] = mean + held * (shifts[w + k]! - mean);
      }
    }
    return turned;
  }

  /** Collect the faces that still turn over. */
  function holdFaces(): void {
    holds.length = 0;
    for (const t of faces) {
      const held: number = LATER * turnOf(t);
      if (held >= 1) continue;
      const i: number = triangles[t]!;
      const j: number = triangles[t + 1]!;
      const k: number = triangles[t + 2]!;
      const x: number = (rest[3 * i]! + rest[3 * j]! + rest[3 * k]!) / 3;
      const y: number = (rest[3 * i +
        1]! +
        rest[3 * j +
        1]! +
        rest[3 * k +
        1]!) /
        3;
      const z: number = (rest[3 * i +
        2]! +
        rest[3 * j +
        2]! +
        rest[3 * k +
        2]!) /
        3;
      holds.push(
        held,
        x,
        y,
        z,
        Math.max(away(i, x, y, z), away(j, x, y, z), away(k, x, y, z)),
      );
    }
  }

  /**
   * Scale each connected patch of shifted vertices by its own smallest
   * turning step, leaving disconnected patches on the same region untouched.
   */
  function holdPatches(): void {
    const slotOfVert: Map<number, number> = new Map();
    const placeOf: ReturnType<typeof prepareSeamWeld> =
      prepareSeamWeld(shifts.length / 3 - 1);
    /** The first pushed vertex at each place. */
    const firstAt: number[] = [];
    const parent: number[] = [];
    const find = (a: number): number => {
      while (parent[a] !== a) {
        const up: number = parent[parent[a]!]!;
        parent[a] = up;
        a = up;
      }
      return a;
    };
    const unite = (a: number, b: number): void => {
      const ra: number = find(a);
      const rb: number = find(b);
      if (ra !== rb) parent[ra] = rb;
    };
    for (const [id, v] of pushed.entries()) {
      slotOfVert.set(v, id);
      parent.push(id);
      const place: number =
        placeOf(rest[3 * v]!, rest[3 * v + 1]!, rest[3 * v + 2]!);
      if (place === firstAt.length) firstAt.push(id);
      else unite(id, firstAt[place]!);
    }
    for (const t of faces) {
      const a: number | undefined = slotOfVert.get(triangles[t]!);
      const b: number | undefined = slotOfVert.get(triangles[t + 1]!);
      const c: number | undefined = slotOfVert.get(triangles[t + 2]!);
      if (a !== undefined && b !== undefined) unite(a, b);
      if (b !== undefined && c !== undefined) unite(b, c);
      if (a !== undefined && c !== undefined) unite(a, c);
    }
    const patchStep: Map<number, number> = new Map();
    for (const t of faces) {
      const held: number = LATER * turnOf(t);
      if (held >= 1) continue;
      const id: number | undefined =
        slotOfVert.get(triangles[t]!) ??
        slotOfVert.get(triangles[t + 1]!) ??
        slotOfVert.get(triangles[t + 2]!);
      if (id === undefined) continue;
      const root: number = find(id);
      const prev: number = patchStep.get(root) ?? 1;
      if (held < prev) patchStep.set(root, held);
    }
    for (const [id, v] of pushed.entries()) {
      const step: number | undefined = patchStep.get(find(id));
      if (step === undefined || step >= 1) continue;
      const o: number = offsets[v]!;
      shifts[o] = step * shifts[o]!;
      shifts[o + 1] = step * shifts[o + 1]!;
      shifts[o + 2] = step * shifts[o + 2]!;
    }
  }

  /** The share of its displacement at which the face loses its area, if it does. */
  function turnOf(t: number): number {
    const i: number = triangles[t]!;
    const j: number = triangles[t + 1]!;
    const k: number = triangles[t + 2]!;
    const r: number = offsets[i]!;
    const s: number = offsets[j]!;
    const w: number = offsets[k]!;
    if ((r | s | w) === 0) return Infinity;
    const ux: number = positions[3 * j]! - positions[3 * i]!;
    const uy: number = positions[3 * j + 1]! - positions[3 * i + 1]!;
    const uz: number = positions[3 * j + 2]! - positions[3 * i + 2]!;
    const vx: number = positions[3 * k]! - positions[3 * i]!;
    const vy: number = positions[3 * k + 1]! - positions[3 * i + 1]!;
    const vz: number = positions[3 * k + 2]! - positions[3 * i + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const c: number = nx * nx + ny * ny + nz * nz;
    if (c === 0) return Infinity; // No initial orientation to preserve.
    const px: number = shifts[s]! - shifts[r]!;
    const py: number = shifts[s + 1]! - shifts[r + 1]!;
    const pz: number = shifts[s + 2]! - shifts[r + 2]!;
    const qx: number = shifts[w]! - shifts[r]!;
    const qy: number = shifts[w + 1]! - shifts[r + 1]!;
    const qz: number = shifts[w + 2]! - shifts[r + 2]!;
    const b: number =
      nx * (py * vz - pz * vy + uy * qz - uz * qy) +
      ny * (pz * vx - px * vz + uz * qx - ux * qz) +
      nz * (px * vy - py * vx + ux * qy - uy * qx);
    const a: number = Math.min(
      0,
      nx * (py * qz - pz * qy) +
        ny * (pz * qx - px * qz) +
        nz * (px * qy - py * qx),
    );
    if (b >= 0 && a === 0) return Infinity;
    // c > 0 and a <= 0 leave one positive root. Rationalize for b < 0 to avoid
    // cancellation and include linear area loss.
    const root: number = Math.sqrt(b * b - 4 * a * c);
    return b < 0 ? (2 * c) / (root - b) : -(b + root) / (2 * a);
  }

  /** Scale every push by the holds about it using an exact X-sweep and coordinate cull. */
  function fade(): void {
    const holdCount: number = holds.length / 5;
    if (holdCount === 0) return;
    const invFade: number = longest > 0 ? longest / FADE : 0;
    const fadeSlope: number = FADE / longest;
    const lows: Float64Array = new Float64Array(holdCount);
    const highs: Float64Array = new Float64Array(holdCount);
    const order: number[] = new Array<number>(holdCount);
    for (let idx: number = 0; idx < holdCount; ++idx) {
      const h: number = 5 * idx;
      const held: number = holds[h]!;
      const hx: number = holds[h + 1]!;
      const hy: number = holds[h + 2]!;
      const hz: number = holds[h + 3]!;
      const reach: number = holds[h + 4]!;
      const rawRadius: number = longest > 0 ? reach + (1 - held) * invFade : reach;
      const radius: number = rawRadius === Infinity
        ? Infinity
        : rawRadius * (1 + 8 * Number.EPSILON) +
          8 * Number.EPSILON * (Math.abs(hx) + Math.abs(hy) + Math.abs(hz) + 1);
      lows[idx] = hx - radius;
      highs[idx] = hx + radius;
      order[idx] = idx;
    }
    order.sort((a, b) => lows[a]! - lows[b]!);
    const active: number[] = [];
    let nextHold: number = 0;
    for (let p: number = 0; p < pushedByX.length; ++p) {
      const v: number = pushedByX[p]!;
      const vx: number = rest[3 * v]!;
      const vy: number = rest[3 * v + 1]!;
      const vz: number = rest[3 * v + 2]!;
      while (nextHold < holdCount && lows[order[nextHold]!]! <= vx)
        active.push(order[nextHold++]!);
      let write: number = 0;
      let scale: number = 1;
      for (let i: number = 0; i < active.length; ++i) {
        const idx: number = active[i]!;
        if (highs[idx]! < vx) continue;
        active[write++] = idx;
        const h: number = 5 * idx;
        const held: number = holds[h]!;
        if (held >= scale) continue;
        const hx: number = holds[h + 1]!;
        const hy: number = holds[h + 2]!;
        const hz: number = holds[h + 3]!;
        const reach: number = holds[h + 4]!;
        const rawLimit: number = longest > 0 ? reach + (scale - held) * invFade : reach;
        const limit: number = rawLimit === Infinity
          ? Infinity
          : rawLimit * (1 + 8 * Number.EPSILON) +
            8 * Number.EPSILON * (Math.abs(vx) + Math.abs(vy) + Math.abs(vz) + Math.abs(hx) + Math.abs(hy) + Math.abs(hz) + 1);
        const dx: number = vx - hx;
        if (Math.abs(dx) > limit) continue;
        const dy: number = vy - hy;
        if (Math.abs(dy) > limit) continue;
        const dz: number = vz - hz;
        if (Math.abs(dz) > limit) continue;
        const distance: number = hypotBinary64(dx, dy, dz) - reach;
        scale = Math.min(scale, distance > 0 ? held + fadeSlope * distance : held);
      }
      active.length = write;
      const o: number = offsets[v]!;
      shifts[o] = scale * shifts[o]!;
      shifts[o + 1] = scale * shifts[o + 1]!;
      shifts[o + 2] = scale * shifts[o + 2]!;
    }
  }

  function away(v: number, x: number, y: number, z: number): number {
    return hypotBinary64(
      rest[3 * v]! - x,
      rest[3 * v + 1]! - y,
      rest[3 * v + 2]! - z,
    );
  }

  function squareAt(o: number): number {
    return squareOf(shifts[o]!) +
      squareOf(shifts[o + 1]!) +
      squareOf(shifts[o + 2]!);
  }
}

/**
 * The first zero of the concave area polynomial bounds the safe step.
 * At a fraction t of that step the projected area retains at least 1 - t
 * of its initial value. Split Smith's one-fifth reserve equally between
 * the edge and face corrections. Each takes at most nine tenths of the
 * way to its own limit. The final patch check uses the face limit alone.
 */
const FIRST: number = 1 - (1 - 0.8) / 2;
/** Bisect the reserve for later corrections so the first hold need not repeat at a rounding tie. */
const LATER: number = (1 + FIRST) / 2;
/** Split the available distance equally between fading from the two ends of an edge. */
const FADE: number = 0.5;
// Allow one edge pass per smoothing ring, one face pass per corner and
// one fading pass per endpoint per ring. A common patch step ends the work.
const STRAIN_ROUNDS: number = 4;
const FACE_ROUNDS: number = 3 * STRAIN_ROUNDS;
const LAST_ROUNDS: number = 2 * STRAIN_ROUNDS;
