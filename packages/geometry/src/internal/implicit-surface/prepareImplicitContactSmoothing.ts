import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IImplicitContactRings } from "./IImplicitContactRings";
import { findSafeShare } from "./findSafeShare";

/**
 * Prepare a per-region post-contact tangential displacement smoother over one
 * region's welded interior surface.
 *
 * Derived: Vaillant et al. 2013, section 5. Per-vertex Newton contact exits
 * leave a sharp displacement step at the contact boundary and uneven lateral
 * spacing inside the crease, so displacements are smoothed across the contact
 * patch and its surrounding neighbour belt before orientation testing.
 *
 * Own:
 * - Smoothing operates on displacements rather than raw positions, so zero
 *   contact produces zero motion and authored surface detail rides unchanged.
 * - Sparse frontier expansion performs the exact equivalent of `PASSES`
 *   full-mesh damped Jacobi sweeps with positive normalized inverse-rest-length
 *   weights: every slot farther than `PASSES` hops is provably zero, so there
 *   is no binary ring-membership switch and the diffusion is 1-Lipschitz across
 *   contact onset.
 * - A 1-Lipschitz scalar obstacle diffusion grades the displacement envelope
 *   `>= |base|` across the contact boundary while linear diffusion of the
 *   displacement vector and its norm supplies a smooth, non-cancelling
 *   direction `vec / mag`. Peak contact slots (`envelope === |base|`) keep
 *   their projected exit without curved-normal energy pumping, rim and belt
 *   slots inherit the coherent smoothed direction continuously across contact
 *   onset, every slot stays within its rest seam geodesic budget, and region
 *   border slots hold their projected displacement so shared seams never tear.
 * - Every moved slot is verified against the posed partner fields. One that
 *   enters a partner backs off to the last safe share of the segment from its
 *   projected base to its smoothed shift, to 2^-10 of the segment, so smoothing
 *   introduces no new partner penetration or crossing.
 *
 * Scratch storage is per-instance and reset strictly over touched slots after
 * every call, so results depend on the current pose alone.
 */
export function prepareImplicitContactSmoothing(
  rings: IImplicitContactRings,
): (
  positions: ArrayLike<number>,
  placed: Int32Array,
  moves: number[],
  activeVerts: readonly number[],
  seamLimit: (vertex: number) => number,
  excessAt: (vertex: number, x: number, y: number, z: number) => number,
  emitted: number[],
) => void {
  const HELD: number = 0;
  const CONTACT: number = 1;
  const BELT: number = 2;

  /**
   * A neighbour average with eigenvalue q multiplies a mode by 1 - w(1 - q).
   * For modes retaining at most half a peak (q from -1 to 1/2), balancing
   * the two endpoint magnitudes gives w = 4/5 and a factor of at most 3/5.
   * Four is the first pass count that brings that factor below the retained
   * centre weight 1/5. This sets the reach of the linear filter. The obstacle
   * and seam constraints still apply on each pass.
   */
  const PASSES: number = 4;
  const DAMPING: number = 4 / 5;
  const KEEP: number = 1 - DAMPING;

  const {
    vertices: ringVerts,
    slots: vertSlots,
    memberOffsets,
    members: slotMembers,
    neighbourOffsets,
    neighbours,
    weights,
    border,
  } = rings;
  const slotCount: number = memberOffsets.length - 1;
  const localOf: Int32Array = new Int32Array(slotCount).fill(-1);

  const touchedSlots: number[] = [];
  const kind: number[] = [];
  const base: number[] = [];
  const baseLen: number[] = [];
  const envelope: number[] = [];
  const nextEnvelope: number[] = [];
  const vec: number[] = [];
  const nextVec: number[] = [];
  const mag: number[] = [];
  const nextMag: number[] = [];
  const value: number[] = [];
  const limit: number[] = [];
  const counts: number[] = [];
  const frontier: number[] = [];
  const grown: number[] = [];

  const slotOf = (v: number): number => {
    if (ringVerts.length === 0) return -1;
    let low: number = 0;
    let high: number = ringVerts.length - 1;
    while (low < high) {
      const middle: number = (low + high) >> 1;
      if (ringVerts[middle]! < v) low = middle + 1;
      else high = middle;
    }
    return ringVerts[low] === v ? vertSlots[low]! : -1;
  };

  const slotSeamLimit = (
    s: number,
    seamLimit: (vertex: number) => number,
  ): number => {
    let cap: number = Infinity;
    for (let j: number = memberOffsets[s]!; j < memberOffsets[s + 1]!; ++j) {
      const b: number = seamLimit(slotMembers[j]!);
      if (b < cap) cap = b;
    }
    return cap;
  };

  return (
    positions,
    placed,
    moves,
    activeVerts,
    seamLimit,
    excessAt,
    emitted,
  ): void => {
    emitted.length = 0;

    // 1. Collect Pass-3 displaced vertices into welded slots.
    for (let i: number = 0; i < activeVerts.length; ++i) {
      const v: number = activeVerts[i]!;
      const offset: number = placed[v]!;
      if (offset === 0) continue;
      const s: number = slotOf(v);
      if (s < 0) {
        emitted.push(v);
        continue;
      }
      const dx: number = moves[offset]!;
      const dy: number = moves[offset + 1]!;
      const dz: number = moves[offset + 2]!;
      let idx: number = localOf[s]!;
      if (idx < 0) {
        idx = touchedSlots.length;
        localOf[s] = idx;
        touchedSlots.push(s);
        kind.push(HELD);
        base.push(dx, dy, dz);
        baseLen.push(0);
        envelope.push(0);
        nextEnvelope.push(0);
        vec.push(0, 0, 0);
        nextVec.push(0, 0, 0);
        mag.push(0);
        nextMag.push(0);
        value.push(0, 0, 0);
        limit.push(Infinity);
        counts.push(1);
        frontier.push(s);
      } else {
        base[3 * idx] = base[3 * idx]! + dx;
        base[3 * idx + 1] = base[3 * idx + 1]! + dy;
        base[3 * idx + 2] = base[3 * idx + 2]! + dz;
        counts[idx] = counts[idx]! + 1;
      }
    }

    if (touchedSlots.length === 0) return;

    // Initialize contact slots with averaged base shifts, scalar obstacle floor
    // and seam caps.
    for (let idx: number = 0; idx < touchedSlots.length; ++idx) {
      const s: number = touchedSlots[idx]!;
      const n: number = counts[idx]!;
      const bx: number = n > 1 ? base[3 * idx]! / n : base[3 * idx]!;
      const by: number = n > 1 ? base[3 * idx + 1]! / n : base[3 * idx + 1]!;
      const bz: number = n > 1 ? base[3 * idx + 2]! / n : base[3 * idx + 2]!;
      base[3 * idx] = bx;
      base[3 * idx + 1] = by;
      base[3 * idx + 2] = bz;
      const length: number = hypotBinary64(bx, by, bz);
      baseLen[idx] = length;
      envelope[idx] = length;
      vec[3 * idx] = bx;
      vec[3 * idx + 1] = by;
      vec[3 * idx + 2] = bz;
      mag[idx] = length;
      if (border[s] || length <= 0) {
        kind[idx] = HELD;
      } else {
        kind[idx] = CONTACT;
        const cap: number = slotSeamLimit(s, seamLimit);
        limit[idx] = cap > length ? cap : length;
      }
    }

    // 2. Sparse full-mesh-equivalent damped Jacobi diffusion passes:
    // - `envelope` solves the 1-Lipschitz scalar obstacle diffusion >= |base|
    //   capped by the seam geodesic budget, grading contact cliffs across the
    //   surrounding belt while satisfying the discrete maximum principle.
    // - `vec` and `mag` diffuse the displacement vector and its scalar norm
    //   linearly so `vec / mag` yields a smooth, non-cancelling unit/sub-unit
    //   direction with zero normal-rotation singularity and zero curved-surface
    //   energy pumping.
    for (let pass: number = 0; pass < PASSES; ++pass) {
      // Expand by one ring before each pass; every slot beyond this frontier
      // has zero neighbours and zero own value on this pass.
      grown.length = 0;
      for (let f: number = 0; f < frontier.length; ++f) {
        const s: number = frontier[f]!;
        for (
          let j: number = neighbourOffsets[s]!;
          j < neighbourOffsets[s + 1]!;
          ++j
        ) {
          const m: number = neighbours[j]!;
          if (localOf[m]! >= 0) continue;
          const idx: number = touchedSlots.length;
          localOf[m] = idx;
          touchedSlots.push(m);
          kind.push(border[m] ? HELD : BELT);
          base.push(0, 0, 0);
          baseLen.push(0);
          envelope.push(0);
          nextEnvelope.push(0);
          vec.push(0, 0, 0);
          nextVec.push(0, 0, 0);
          mag.push(0);
          nextMag.push(0);
          value.push(0, 0, 0);
          limit.push(border[m] ? 0 : slotSeamLimit(m, seamLimit));
          counts.push(0);
          grown.push(m);
        }
      }
      frontier.length = 0;
      for (let g: number = 0; g < grown.length; ++g) frontier.push(grown[g]!);

      for (let idx: number = 0; idx < touchedSlots.length; ++idx) {
        const k: number = kind[idx]!;
        if (k === HELD) {
          nextEnvelope[idx] = envelope[idx]!;
          nextVec[3 * idx] = vec[3 * idx]!;
          nextVec[3 * idx + 1] = vec[3 * idx + 1]!;
          nextVec[3 * idx + 2] = vec[3 * idx + 2]!;
          nextMag[idx] = mag[idx]!;
          continue;
        }
        const s: number = touchedSlots[idx]!;
        let ms: number = 0;
        let mvx: number = 0;
        let mvy: number = 0;
        let mvz: number = 0;
        let mm: number = 0;
        for (
          let j: number = neighbourOffsets[s]!;
          j < neighbourOffsets[s + 1]!;
          ++j
        ) {
          const nbLocal: number = localOf[neighbours[j]!]!;
          if (nbLocal < 0) continue;
          const w: number = weights[j]!;
          ms += w * envelope[nbLocal]!;
          mvx += w * vec[3 * nbLocal]!;
          mvy += w * vec[3 * nbLocal + 1]!;
          mvz += w * vec[3 * nbLocal + 2]!;
          mm += w * mag[nbLocal]!;
        }
        let nextS: number = KEEP * envelope[idx]! + DAMPING * ms;
        const floor: number = baseLen[idx]!;
        if (nextS < floor) nextS = floor;
        const cap: number = limit[idx]!;
        if (nextS > cap) nextS = cap;
        nextEnvelope[idx] = nextS;
        nextVec[3 * idx] = KEEP * vec[3 * idx]! + DAMPING * mvx;
        nextVec[3 * idx + 1] = KEEP * vec[3 * idx + 1]! + DAMPING * mvy;
        nextVec[3 * idx + 2] = KEEP * vec[3 * idx + 2]! + DAMPING * mvz;
        nextMag[idx] = KEEP * mag[idx]! + DAMPING * mm;
      }

      for (let i: number = 0; i < touchedSlots.length; ++i) {
        envelope[i] = nextEnvelope[i]!;
        mag[i] = nextMag[i]!;
      }
      for (let i: number = 0; i < 3 * touchedSlots.length; ++i)
        vec[i] = nextVec[i]!;
    }

    // Reconstruct displacements: `base + (envelope - |base|) * (vec / mag)`.
    // Peak/interior contact slots (`envelope === |base|`) keep `base` exactly
    // without curved-normal energy pumping, while rim and belt slots inherit
    // the coherent smoothed direction continuously across contact onset.
    for (let idx: number = 0; idx < touchedSlots.length; ++idx) {
      const bx: number = base[3 * idx]!;
      const by: number = base[3 * idx + 1]!;
      const bz: number = base[3 * idx + 2]!;
      const extra: number = envelope[idx]! - baseLen[idx]!;
      const m: number = mag[idx]!;
      if (kind[idx] === HELD || extra <= 0 || m <= 0) {
        value[3 * idx] = bx;
        value[3 * idx + 1] = by;
        value[3 * idx + 2] = bz;
      } else {
        const scale: number = extra / m;
        value[3 * idx] = bx + scale * vec[3 * idx]!;
        value[3 * idx + 1] = by + scale * vec[3 * idx + 1]!;
        value[3 * idx + 2] = bz + scale * vec[3 * idx + 2]!;
      }
    }

    // 3. Partner-field safety backoff: keep every smoothed vertex outside all
    // candidate partners' creases without discontinuous reversion.
    for (let idx: number = 0; idx < touchedSlots.length; ++idx) {
      if (kind[idx] === HELD) continue;
      const vx: number = value[3 * idx]!;
      const vy: number = value[3 * idx + 1]!;
      const vz: number = value[3 * idx + 2]!;
      const bx: number = base[3 * idx]!;
      const by: number = base[3 * idx + 1]!;
      const bz: number = base[3 * idx + 2]!;
      if (vx === bx && vy === by && vz === bz) continue;
      const s: number = touchedSlots[idx]!;
      const anchor: number = slotMembers[memberOffsets[s]!]!;
      const px: number = positions[3 * anchor]!;
      const py: number = positions[3 * anchor + 1]!;
      const pz: number = positions[3 * anchor + 2]!;
      const e1: number = excessAt(anchor, px + vx, py + vy, pz + vz);
      if (e1 <= 0) continue;
      const e0: number = excessAt(anchor, px + bx, py + by, pz + bz);
      const ceiling: number = e0 > 0 ? e0 : 0;
      if (e1 <= ceiling) continue;
      const dx: number = vx - bx;
      const dy: number = vy - by;
      const dz: number = vz - bz;
      const share: number = findSafeShare(
        (at: number): number =>
          excessAt(
            anchor,
            px + bx + at * dx,
            py + by + at * dy,
            pz + bz + at * dz,
          ) - ceiling,
        e0 - ceiling,
        e1 - ceiling,
      );
      value[3 * idx] = bx + share * dx;
      value[3 * idx + 1] = by + share * dy;
      value[3 * idx + 2] = bz + share * dz;
    }

    // 4. Write welded displacements back into `placed`/`moves` and record all
    // emitted mesh vertices in strictly ascending order.
    for (let idx: number = 0; idx < touchedSlots.length; ++idx) {
      const s: number = touchedSlots[idx]!;
      const vx: number = value[3 * idx]!;
      const vy: number = value[3 * idx + 1]!;
      const vz: number = value[3 * idx + 2]!;
      const nonzero: boolean = vx !== 0 || vy !== 0 || vz !== 0;
      for (let j: number = memberOffsets[s]!; j < memberOffsets[s + 1]!; ++j) {
        const v: number = slotMembers[j]!;
        let offset: number = placed[v]!;
        if (!nonzero) {
          if (offset !== 0) placed[v] = 0;
          continue;
        }
        if (offset === 0) {
          offset = moves.length;
          placed[v] = offset;
          moves.push(vx, vy, vz);
        } else {
          moves[offset] = vx;
          moves[offset + 1] = vy;
          moves[offset + 2] = vz;
        }
        emitted.push(v);
      }
      localOf[s] = -1;
    }
    emitted.sort((a: number, b: number): number => a - b);

    touchedSlots.length = 0;
    kind.length = 0;
    base.length = 0;
    baseLen.length = 0;
    envelope.length = 0;
    nextEnvelope.length = 0;
    vec.length = 0;
    nextVec.length = 0;
    mag.length = 0;
    nextMag.length = 0;
    value.length = 0;
    limit.length = 0;
    counts.length = 0;
    frontier.length = 0;
    grown.length = 0;
  };
}
