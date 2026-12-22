import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import { appendHumanBodyWeightDenseRow } from "./appendHumanBodyWeightDenseRow";

/**
 * Smooth transferred weights around the vertices that had no match.
 *
 * This is `smooth` of the skin weight transfer of Abdrashitov et al. 2023
 * (rin-23/RobustSkinWeightsTransferCode a60263c, `src/utils.py`, MIT) with its
 * ten steps at strength 0.2. From each unmatched vertex a search along the
 * edges reaches the vertices within `limit` of it. Each step then moves the
 * reached rows, one after another in vertex order, a fifth of the way to the
 * mean of their neighbours' current rows.
 *
 * Seam copies are one vertex. An anchored row, which the source has no
 * counterpart for, feeds its neighbours and keeps its own value.
 *
 * @param input The skin, with a row for every vertex that is not anchored.
 * @param missing First seam copies that had no match, ascending.
 * @param limit Reach of the search around an unmatched vertex, metres.
 */
export function smoothHumanBodyWeights(
  input: IHumanBodyWeightBinding,
  missing: readonly number[],
  limit: number,
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void,
): void {
  if (missing.length === 0) return;
  const start: number = onSubStage === undefined ? 0 : performance.now();
  const { positions, indices, coincident, rows } = input;
  const vertexCount: number = coincident.length;
  const { starts, neighbours } = listNeighbours(indices, coincident);

  const reached: Uint8Array = new Uint8Array(vertexCount);
  for (let i: number = 0; i < missing.length; ++i) reached[missing[i]!] = 1;
  const stack: Int32Array = new Int32Array(vertexCount);
  const limit2: number = limit * limit;
  const limitLow2: number = limit2 * (1 - 1e-12);
  const limitHigh2: number = limit2 * (1 + 1e-12);
  for (let sIdx: number = 0; sIdx < missing.length; ++sIdx) {
    const seed: number = missing[sIdx]!;
    const x: number = positions[3 * seed]!;
    const y: number = positions[3 * seed + 1]!;
    const z: number = positions[3 * seed + 2]!;
    let top: number = 1;
    stack[0] = seed;
    while (top !== 0) {
      const v: number = stack[--top]!;
      const kEnd: number = starts[v + 1]!;
      for (let k: number = starts[v]!; k < kEnd; ++k) {
        const n: number = neighbours[k]!;
        if (reached[n] === 1) continue;
        const n3: number = 3 * n;
        const dx: number = x - positions[n3]!;
        if (dx >= limit || dx <= -limit) continue;
        const dy: number = y - positions[n3 + 1]!;
        if (dy >= limit || dy <= -limit) continue;
        const dz: number = z - positions[n3 + 2]!;
        if (dz >= limit || dz <= -limit) continue;
        const d2: number = dx * dx + dy * dy + dz * dz;
        if (d2 > limitHigh2) continue;
        if (d2 >= limitLow2 && Math.hypot(dx, dy, dz) >= limit) continue;
        reached[n] = 1;
        stack[top++] = n;
      }
    }
  }

  // Number the moving rows first, then the rows they read.
  const rowOf: Int32Array = new Int32Array(vertexCount).fill(-1);
  const members: number[] = [];
  for (let v: number = 0; v < vertexCount; ++v)
    if (reached[v] === 1 && rows.starts[v]! >= 0 && starts[v] !== starts[v + 1])
      rowOf[v] = members.push(v) - 1;
  const moving: number = members.length;
  for (let i: number = 0; i < moving; ++i) {
    const v: number = members[i]!;
    for (let k: number = starts[v]!; k < starts[v + 1]!; ++k) {
      const n: number = neighbours[k]!;
      if (rowOf[n] === -1) rowOf[n] = members.push(n) - 1;
    }
  }
  const width: number = input.palette.length;
  const words: number = (width + 31) >>> 5;
  // The skin stores weights in steps of 1 / 65535. Entries up to this bound add
  // up to at most half a step in a whole row, so they cannot reach the skin,
  // yet each would travel ten rings outward and widen every row there.
  const negligible: number = 1 / (2 * 65535 * width);
  // Pre-pack compact neighbour CSR over row indices so the 10 Gauss-Seidel
  // passes never touch full-mesh `members`/`starts`/`neighbours`/`rowOf`.
  const nbrStarts: Int32Array = new Int32Array(moving + 1);
  let totalNbrs: number = 0;
  for (let i: number = 0; i < moving; ++i) {
    const v: number = members[i]!;
    totalNbrs += starts[v + 1]! - starts[v]!;
    nbrStarts[i + 1] = totalNbrs;
  }
  const nbrRows: Int32Array = new Int32Array(totalNbrs);
  let nbrOut: number = 0;
  for (let i: number = 0; i < moving; ++i) {
    const v: number = members[i]!;
    for (let k: number = starts[v]!; k < starts[v + 1]!; ++k)
      nbrRows[nbrOut++] = rowOf[neighbours[k]!]!;
  }

  // Record each row's initial nonzero palette slots in a compact bitset
  // (3 u32 words for 86 joints, ~5 MB total), then propagate masks for STEPS
  // Gauss-Seidel passes to find the exact active slot support per row before
  // allocating sparse value storage (~10x smaller than dense members * width).
  const rowMask: Uint32Array = new Uint32Array(members.length * words);
  for (let i: number = 0; i < members.length; ++i) {
    const v: number = members[i]!;
    const from: number = rows.starts[v]!;
    const mBase: number = i * words;
    if (from >= 0) {
      const end: number = from + rows.counts[v]!;
      for (let k: number = from; k < end; ++k) {
        if (rows.weights[k]! <= negligible) continue;
        const slot: number = rows.slots[k]!;
        rowMask[mBase + (slot >>> 5)] =
          (rowMask[mBase + (slot >>> 5)]! | (1 << (slot & 31))) >>> 0;
      }
    } else {
      for (let k: number = 4 * v; k < 4 * v + 4; ++k) {
        if (input.weights[k] === 0) continue;
        const slot: number = input.boneIndices[k]!;
        rowMask[mBase + (slot >>> 5)] =
          (rowMask[mBase + (slot >>> 5)]! | (1 << (slot & 31))) >>> 0;
      }
    }
  }
  for (let step: number = 0; step < STEPS; ++step) {
    for (let i: number = 0; i < moving; ++i) {
      const mOwn: number = i * words;
      const k0: number = nbrStarts[i]!;
      const k1: number = nbrStarts[i + 1]!;
      if (words === 3) {
        let w0: number = rowMask[mOwn]!;
        let w1: number = rowMask[mOwn + 1]!;
        let w2: number = rowMask[mOwn + 2]!;
        for (let k: number = k0; k < k1; ++k) {
          const mOther: number = nbrRows[k]! * 3;
          w0 = (w0 | rowMask[mOther]!) >>> 0;
          w1 = (w1 | rowMask[mOther + 1]!) >>> 0;
          w2 = (w2 | rowMask[mOther + 2]!) >>> 0;
        }
        rowMask[mOwn] = w0;
        rowMask[mOwn + 1] = w1;
        rowMask[mOwn + 2] = w2;
      } else {
        for (let k: number = k0; k < k1; ++k) {
          const mOther: number = nbrRows[k]! * words;
          for (let w: number = 0; w < words; ++w)
            rowMask[mOwn + w] =
              (rowMask[mOwn + w]! | rowMask[mOther + w]!) >>> 0;
        }
      }
    }
  }

  const rowOff: Int32Array = new Int32Array(members.length + 1);
  let totalSlots: number = 0;
  for (let i: number = 0; i < members.length; ++i) {
    const mBase: number = i * words;
    for (let w: number = 0; w < words; ++w) {
      let bits: number = rowMask[mBase + w]!;
      while (bits !== 0) {
        bits = (bits & (bits - 1)) >>> 0;
        ++totalSlots;
      }
    }
    rowOff[i + 1] = totalSlots;
  }
  const slotIds: Uint16Array = new Uint16Array(totalSlots);
  const vals: Float64Array = new Float64Array(totalSlots);
  const slotPos: Int32Array = new Int32Array(width).fill(-1);
  let outPos: number = 0;
  for (let i: number = 0; i < members.length; ++i) {
    const mBase: number = i * words;
    const o0: number = outPos;
    for (let w: number = 0; w < words; ++w) {
      let bits: number = rowMask[mBase + w]!;
      const shift: number = w << 5;
      while (bits !== 0) {
        const lsb: number = bits & -bits;
        const slot: number = shift + (31 - Math.clz32(lsb));
        slotIds[outPos] = slot;
        slotPos[slot] = outPos;
        ++outPos;
        bits = (bits ^ lsb) >>> 0;
      }
    }
    const v: number = members[i]!;
    const from: number = rows.starts[v]!;
    if (from >= 0) {
      const end: number = from + rows.counts[v]!;
      for (let k: number = from; k < end; ++k) {
        const w: number = rows.weights[k]!;
        if (w <= negligible) continue;
        vals[slotPos[rows.slots[k]!]!] = w;
      }
    } else {
      for (let k: number = 4 * v; k < 4 * v + 4; ++k) {
        const w: number = input.weights[k]!;
        if (w === 0) continue;
        const pos: number = slotPos[input.boneIndices[k]!]!;
        vals[pos] = vals[pos]! + w;
      }
    }
    for (let p: number = o0; p < outPos; ++p) slotPos[slotIds[p]!] = -1;
  }

  // Precompute whether every neighbour `m` of row `i` shares the exact same
  // active-slot bitmask as `i`. When true, all neighbours share identical
  // ascending slot positions `[0..len)`, so Gauss-Seidel updates stream
  // sequentially over `vals` with zero `slotIds` loads or `acc[]` indirection
  // while preserving exact left-to-right IEEE-754 addition order.
  const sameMask: Uint8Array = new Uint8Array(moving);
  for (let i: number = 0; i < moving; ++i) {
    const mOwn: number = i * words;
    const k0: number = nbrStarts[i]!;
    const k1: number = nbrStarts[i + 1]!;
    let same: boolean = true;
    if (words === 3) {
      const w0: number = rowMask[mOwn]!;
      const w1: number = rowMask[mOwn + 1]!;
      const w2: number = rowMask[mOwn + 2]!;
      for (let k: number = k0; k < k1; ++k) {
        const mOther: number = nbrRows[k]! * 3;
        if (
          rowMask[mOther] !== w0 ||
          rowMask[mOther + 1] !== w1 ||
          rowMask[mOther + 2] !== w2
        ) {
          same = false;
          break;
        }
      }
    } else {
      for (let k: number = k0; k < k1; ++k) {
        const mOther: number = nbrRows[k]! * words;
        for (let w: number = 0; w < words; ++w) {
          if (rowMask[mOther + w] !== rowMask[mOwn + w]) {
            same = false;
            break;
          }
        }
        if (!same) break;
      }
    }
    if (same) sameMask[i] = 1;
  }

  // Run STEPS Gauss-Seidel passes over the compact sparse rows using an L1-resident
  // dense scratch row. Every active slot receives the exact same sequence of
  // float64 additions (`keep * own + scale * nbr_0 + ...`) as the dense loop.
  const acc: Float64Array = new Float64Array(width);
  const keep: number = 1 - STRENGTH;
  for (let step: number = 0; step < STEPS; ++step) {
    for (let i: number = 0; i < moving; ++i) {
      const o0: number = rowOff[i]!;
      const o1: number = rowOff[i + 1]!;
      const k0: number = nbrStarts[i]!;
      const k1: number = nbrStarts[i + 1]!;
      const deg: number = k1 - k0;
      const scale: number = STRENGTH / deg;
      if (sameMask[i] === 1) {
        const len: number = o1 - o0;
        if (deg === 6) {
          const n0: number = rowOff[nbrRows[k0]!]!;
          const n1: number = rowOff[nbrRows[k0 + 1]!]!;
          const n2: number = rowOff[nbrRows[k0 + 2]!]!;
          const n3: number = rowOff[nbrRows[k0 + 3]!]!;
          const n4: number = rowOff[nbrRows[k0 + 4]!]!;
          const n5: number = rowOff[nbrRows[k0 + 5]!]!;
          for (let t: number = 0; t < len; ++t) {
            vals[o0 + t] =
              keep * vals[o0 + t]! +
              scale * vals[n0 + t]! +
              scale * vals[n1 + t]! +
              scale * vals[n2 + t]! +
              scale * vals[n3 + t]! +
              scale * vals[n4 + t]! +
              scale * vals[n5 + t]!;
          }
          continue;
        }
        for (let t: number = 0; t < len; ++t)
          vals[o0 + t] = keep * vals[o0 + t]!;
        for (let k: number = k0; k < k1; ++k) {
          const m0: number = rowOff[nbrRows[k]!]!;
          for (let t: number = 0; t < len; ++t)
            vals[o0 + t] = vals[o0 + t]! + scale * vals[m0 + t]!;
        }
        continue;
      }
      if (o1 - o0 === 1) {
        let sum: number = keep * vals[o0]!;
        for (let k: number = k0; k < k1; ++k) {
          const m: number = nbrRows[k]!;
          const m0: number = rowOff[m]!;
          if (m0 < rowOff[m + 1]!) sum += scale * vals[m0]!;
        }
        vals[o0] = sum;
        continue;
      }
      for (let p: number = o0; p < o1; ++p)
        acc[slotIds[p]!] = keep * vals[p]!;
      for (let k: number = k0; k < k1; ++k) {
        const m: number = nbrRows[k]!;
        const m0: number = rowOff[m]!;
        const m1: number = rowOff[m + 1]!;
        for (let p: number = m0; p < m1; ++p) {
          const s: number = slotIds[p]!;
          acc[s] = acc[s]! + scale * vals[p]!;
        }
      }
      for (let p: number = o0; p < o1; ++p) {
        const s: number = slotIds[p]!;
        vals[p] = acc[s]!;
        acc[s] = 0;
      }
    }
  }

  const used: Int32Array = new Int32Array(width);
  for (let i: number = 0; i < moving; ++i) {
    let count: number = 0;
    let sum: number = 0;
    const o0: number = rowOff[i]!;
    const o1: number = rowOff[i + 1]!;
    for (let p: number = o0; p < o1; ++p) {
      const val: number = vals[p]!;
      if (val > 0) {
        const j: number = slotIds[p]!;
        used[count++] = j;
        acc[j] = val;
        sum += val;
      }
    }
    appendHumanBodyWeightDenseRow(rows, members[i]!, used, count, acc, sum);
    for (let c: number = 0; c < count; ++c) acc[used[c]!] = 0;
  }
  if (onSubStage !== undefined)
    onSubStage({
      stage: "bodyTransfer",
      subStage: "smooth",
      milliseconds: performance.now() - start,
      counts: { smoothedVertices: moving, readVertices: members.length },
    });
}

/** `num_smooth_iter_steps` of the source. */
const STEPS: number = 10;
/** `smooth_alpha` of the source. */
const STRENGTH: number = 0.2;

/** Each first seam copy's neighbours once and ascending, as libigl's `adjacency_list`. */
function listNeighbours(
  indices: ArrayLike<number>,
  coincident: Int32Array,
): { starts: Int32Array; neighbours: Int32Array } {
  const count: number = coincident.length;
  const degrees: Int32Array = new Int32Array(count + 1);
  const idxLen: number = indices.length;
  let identityCoincident: boolean = true;
  for (let v: number = 0; v < count; ++v) {
    if (coincident[v] !== v) {
      identityCoincident = false;
      break;
    }
  }
  const ends: Int32Array = new Int32Array(2 * idxLen);
  let length: number = 0;
  if (identityCoincident) {
    for (let i: number = 0; i < idxLen; i += 3) {
      const a: number = indices[i]!;
      const b: number = indices[i + 1]!;
      const c: number = indices[i + 2]!;
      if (a !== b) {
        ends[length++] = a;
        ends[length++] = b;
        degrees[a + 1] = degrees[a + 1]! + 1;
        degrees[b + 1] = degrees[b + 1]! + 1;
      }
      if (b !== c) {
        ends[length++] = b;
        ends[length++] = c;
        degrees[b + 1] = degrees[b + 1]! + 1;
        degrees[c + 1] = degrees[c + 1]! + 1;
      }
      if (c !== a) {
        ends[length++] = c;
        ends[length++] = a;
        degrees[c + 1] = degrees[c + 1]! + 1;
        degrees[a + 1] = degrees[a + 1]! + 1;
      }
    }
  } else {
    for (let i: number = 0; i < idxLen; i += 3) {
      const a: number = coincident[indices[i]!]!;
      const b: number = coincident[indices[i + 1]!]!;
      const c: number = coincident[indices[i + 2]!]!;
      if (a !== b) {
        ends[length++] = a;
        ends[length++] = b;
        degrees[a + 1] = degrees[a + 1]! + 1;
        degrees[b + 1] = degrees[b + 1]! + 1;
      }
      if (b !== c) {
        ends[length++] = b;
        ends[length++] = c;
        degrees[b + 1] = degrees[b + 1]! + 1;
        degrees[c + 1] = degrees[c + 1]! + 1;
      }
      if (c !== a) {
        ends[length++] = c;
        ends[length++] = a;
        degrees[c + 1] = degrees[c + 1]! + 1;
        degrees[a + 1] = degrees[a + 1]! + 1;
      }
    }
  }
  for (let v: number = 0; v < count; ++v)
    degrees[v + 1] = degrees[v + 1]! + degrees[v]!;
  const cursor: Int32Array = degrees.slice(0, count);
  const all: Int32Array = new Int32Array(length);
  for (let i: number = 0; i < length; i += 2) {
    const u: number = ends[i]!;
    const w: number = ends[i + 1]!;
    const pu: number = cursor[u]!;
    all[pu] = w;
    cursor[u] = pu + 1;
    const pw: number = cursor[w]!;
    all[pw] = u;
    cursor[w] = pw + 1;
  }
  const starts: Int32Array = new Int32Array(count + 1);
  let written: number = 0;
  for (let v: number = 0; v < count; ++v) {
    const begin: number = degrees[v]!;
    const end: number = degrees[v + 1]!;
    for (let i: number = begin + 1; i < end; ++i) {
      const key: number = all[i]!;
      let j: number = i - 1;
      while (j >= begin && all[j]! > key) {
        all[j + 1] = all[j]!;
        --j;
      }
      all[j + 1] = key;
    }
    if (begin < end) {
      let prev: number = all[begin]!;
      all[written++] = prev;
      for (let k: number = begin + 1; k < end; ++k) {
        const cur: number = all[k]!;
        if (cur !== prev) {
          all[written++] = cur;
          prev = cur;
        }
      }
    }
    starts[v + 1] = written;
  }
  return { starts, neighbours: all.subarray(0, written) };
}
