/**
 * Prepare the storing of a skin's morph targets from their vertex shifts.
 *
 * A target lists every vertex of a triangle with a moved corner, a moved
 * vertex with its shift and every other with none. Its normal delta is the
 * moved surface's area-weighted vertex normal, the rest normals' rule, minus
 * the rest normal, so the shading follows the shape the target makes. The
 * triangles round each vertex are gathered once and serve every target.
 *
 * When `reach` names the superset of vertices the caller's targets may move,
 * the vertex-triangle fan, stamp buffers and lazy posed cache are scoped to
 * the two-ring submesh around `reach` instead of the entire body, producing
 * bit-identical outputs while avoiding whole-body buffer allocations. If a
 * later call moves a vertex outside `reach`, the fan transparently expands to
 * the full mesh once.
 *
 * A target the skinning turns as it applies, a corrective stored by the
 * skinning's inverse (Lewis, Cordner and Fong 2000), takes its normal from
 * the posed surface it makes instead, carried back by the same inverse: the
 * renderer adds the normal delta to the rest normal and turns the sum with
 * the vertex's skinning, so the delta that shades the posed surface is that
 * surface's normal turned back, less the rest normal. The rest-frame shape
 * of such a target, the rest positions plus shifts that undo a blend whose
 * weight varies across the skin, is no surface anyone sees.
 *
 * @param mesh The skin's rest positions, area-weighted unit normals and
 *   triangles.
 * @param reach Optional superset of vertex indices that targets may move.
 * @returns For a shift per vertex and the vertices it moves, and for a
 *   target the skinning turns its posed surface by vertex and the inverse
 *   that carries a normal back to the rest frame, the target's ascending
 *   indices, position deltas and normal deltas; the caller clears its shifts.
 */
export function prepareHumanSkinTargetShape(
  mesh: {
    positions: ArrayLike<number>;
    normals: ArrayLike<number>;
    indices: ArrayLike<number>;
  },
  reach?: Iterable<number>,
): (
  shift: Float64Array,
  moved: readonly number[],
  pose?: {
    at: (v: number, out: number[]) => void;
    back: (v: number, normal: readonly number[], out: number[]) => void;
  },
) => { indices: number[]; positions: number[]; normals: number[] } {
  const vertexCount: number = mesh.positions.length / 3;
  const triangleCount: number = mesh.indices.length / 3;
  const meshPositions: ArrayLike<number> = mesh.positions;
  const meshNormals: ArrayLike<number> = mesh.normals;
  const meshIndices: ArrayLike<number> = mesh.indices;

  interface IScopedFan {
    full: boolean;
    /** Exact membership mask for declared `reach` (`1` inside, `0` outside), or `null` when `full`. */
    inReach: Uint8Array | null;
    /** Local vertex id in `[0, ring1Count)` for 1-ring vertices, `[ring1Count, ring2Count)` for 2-ring corners, `-1` outside. */
    localOf: Int32Array | null;
    /** Strictly ascending global vertex id for each local ring-1 vertex `[0, ring1Count)`, or `null` when `full`. */
    ring1Global: Int32Array | null;
    ring1Count: number;
    ring2Count: number;
    /** Triangle vertices as global vertex indices, 3 per kept triangle (or `meshIndices` when `full`). */
    triVerts: ArrayLike<number>;
    /** Triangle vertices as local indices `[0, ring2Count)`, 3 per kept triangle, or `null` when `full`. */
    triLocalVerts: Int32Array | null;
    fanStarts: Int32Array;
    fans: Int32Array;
    turned: Uint8Array;
    turnedBuffer: Int32Array;
    stamps: Int32Array;
    accumulated: Float64Array;
    posed: Float64Array | null;
    posedStamps: Int32Array | null;
  }

  function buildFull(): IScopedFan {
    const fanStarts: Int32Array = new Int32Array(vertexCount + 1);
    const indexLen: number = 3 * triangleCount;
    for (let k: number = 0; k < indexLen; ++k) {
      const idx: number = meshIndices[k]! + 1;
      fanStarts[idx] = fanStarts[idx]! + 1;
    }
    for (let v: number = 0; v < vertexCount; ++v)
      fanStarts[v + 1] = fanStarts[v + 1]! + fanStarts[v]!;
    const fans: Int32Array = new Int32Array(indexLen);
    const next: Int32Array = fanStarts.slice(0, vertexCount);
    for (let t: number = 0; t < triangleCount; ++t) {
      const base: number = 3 * t;
      const v0: number = meshIndices[base]!;
      const v1: number = meshIndices[base + 1]!;
      const v2: number = meshIndices[base + 2]!;
      const p0: number = next[v0]!;
      next[v0] = p0 + 1;
      fans[p0] = t;
      const p1: number = next[v1]!;
      next[v1] = p1 + 1;
      fans[p1] = t;
      const p2: number = next[v2]!;
      next[v2] = p2 + 1;
      fans[p2] = t;
    }
    return {
      full: true,
      inReach: null,
      localOf: null,
      ring1Global: null,
      ring1Count: vertexCount,
      ring2Count: vertexCount,
      triVerts: meshIndices,
      triLocalVerts: null,
      fanStarts,
      fans,
      turned: new Uint8Array(vertexCount),
      turnedBuffer: new Int32Array(vertexCount),
      stamps: new Int32Array(triangleCount),
      accumulated: new Float64Array(3 * vertexCount),
      posed: null,
      posedStamps: null,
    };
  }

  function buildScoped(scope: Iterable<number>): IScopedFan {
    const inReach: Uint8Array = new Uint8Array(vertexCount);
    let reachCount: number = 0;
    for (const v of scope) {
      if (v >= 0 && v < vertexCount && inReach[v] === 0) {
        inReach[v] = 1;
        ++reachCount;
      }
    }
    if (reachCount === 0 || reachCount * 2 >= vertexCount) return buildFull();

    // Pass 1: mark the 1-ring of `reach` (every vertex that can enter `turnedVertices`).
    const inRing1: Uint8Array = new Uint8Array(vertexCount);
    for (let v: number = 0; v < vertexCount; ++v)
      if (inReach[v] === 1) inRing1[v] = 1;
    for (let t: number = 0; t < triangleCount; ++t) {
      const base: number = 3 * t;
      const v0: number = meshIndices[base]!;
      const v1: number = meshIndices[base + 1]!;
      const v2: number = meshIndices[base + 2]!;
      if (inReach[v0] === 1 || inReach[v1] === 1 || inReach[v2] === 1) {
        inRing1[v0] = 1;
        inRing1[v1] = 1;
        inRing1[v2] = 1;
      }
    }

    const localOf: Int32Array = new Int32Array(vertexCount).fill(-1);
    let ring1Count: number = 0;
    for (let v: number = 0; v < vertexCount; ++v)
      if (inRing1[v] === 1) localOf[v] = ring1Count++;
    if (ring1Count * 2 >= vertexCount) return buildFull();
    const ring1Global: Int32Array = new Int32Array(ring1Count);
    for (let v: number = 0; v < vertexCount; ++v) {
      const l: number = localOf[v]!;
      if (l >= 0) ring1Global[l] = v;
    }

    // Pass 2: count 2-ring triangles and fan degrees for ring-1 vertices, and
    // assign compact ids `[ring1Count, ring2Count)` to remaining 2-ring corners.
    const fanStarts: Int32Array = new Int32Array(ring1Count + 1);
    let ring2Count: number = ring1Count;
    let scopedTriCount: number = 0;
    for (let t: number = 0; t < triangleCount; ++t) {
      const base: number = 3 * t;
      const v0: number = meshIndices[base]!;
      const v1: number = meshIndices[base + 1]!;
      const v2: number = meshIndices[base + 2]!;
      const l0: number = localOf[v0]!;
      const l1: number = localOf[v1]!;
      const l2: number = localOf[v2]!;
      const r0: boolean = l0 >= 0 && l0 < ring1Count;
      const r1: boolean = l1 >= 0 && l1 < ring1Count;
      const r2: boolean = l2 >= 0 && l2 < ring1Count;
      if (!r0 && !r1 && !r2) continue;
      ++scopedTriCount;
      if (r0) fanStarts[l0 + 1] = fanStarts[l0 + 1]! + 1;
      else if (l0 < 0) localOf[v0] = ring2Count++;
      if (r1) fanStarts[l1 + 1] = fanStarts[l1 + 1]! + 1;
      else if (l1 < 0) localOf[v1] = ring2Count++;
      if (r2) fanStarts[l2 + 1] = fanStarts[l2 + 1]! + 1;
      else if (l2 < 0) localOf[v2] = ring2Count++;
    }
    for (let l: number = 0; l < ring1Count; ++l)
      fanStarts[l + 1] = fanStarts[l + 1]! + fanStarts[l]!;

    const fans: Int32Array = new Int32Array(fanStarts[ring1Count]!);
    const next: Int32Array = fanStarts.slice(0, ring1Count);
    const triVerts: Int32Array = new Int32Array(3 * scopedTriCount);
    const triLocalVerts: Int32Array = new Int32Array(3 * scopedTriCount);
    let st: number = 0;
    for (let t: number = 0; t < triangleCount; ++t) {
      const base: number = 3 * t;
      const v0: number = meshIndices[base]!;
      const v1: number = meshIndices[base + 1]!;
      const v2: number = meshIndices[base + 2]!;
      const l0: number = localOf[v0]!;
      const l1: number = localOf[v1]!;
      const l2: number = localOf[v2]!;
      const r0: boolean = l0 >= 0 && l0 < ring1Count;
      const r1: boolean = l1 >= 0 && l1 < ring1Count;
      const r2: boolean = l2 >= 0 && l2 < ring1Count;
      if (!r0 && !r1 && !r2) continue;
      const sBase: number = 3 * st;
      triVerts[sBase] = v0;
      triVerts[sBase + 1] = v1;
      triVerts[sBase + 2] = v2;
      triLocalVerts[sBase] = l0;
      triLocalVerts[sBase + 1] = l1;
      triLocalVerts[sBase + 2] = l2;
      if (r0) {
        const p: number = next[l0]!;
        next[l0] = p + 1;
        fans[p] = st;
      }
      if (r1) {
        const p: number = next[l1]!;
        next[l1] = p + 1;
        fans[p] = st;
      }
      if (r2) {
        const p: number = next[l2]!;
        next[l2] = p + 1;
        fans[p] = st;
      }
      ++st;
    }

    return {
      full: false,
      inReach,
      localOf,
      ring1Global,
      ring1Count,
      ring2Count,
      triVerts,
      triLocalVerts,
      fanStarts,
      fans,
      turned: new Uint8Array(ring1Count),
      turnedBuffer: new Int32Array(ring1Count),
      stamps: new Int32Array(scopedTriCount),
      accumulated: new Float64Array(3 * ring1Count),
      posed: null,
      posedStamps: null,
    };
  }

  let state: IScopedFan =
    reach !== undefined ? buildScoped(reach) : buildFull();
  let stamp: number = 0;
  const a: number[] = [0, 0, 0];
  const b: number[] = [0, 0, 0];
  const c: number[] = [0, 0, 0];
  const sum: number[] = [0, 0, 0];

  return (
    shift: Float64Array,
    moved: readonly number[],
    pose?: {
      at: (v: number, out: number[]) => void;
      back: (v: number, normal: readonly number[], out: number[]) => void;
    },
  ): { indices: number[]; positions: number[]; normals: number[] } => {
    // Expand transparently to the full mesh if any moved vertex lies outside `reach`
    // (including 1-ring neighbours of `reach`, whose incident triangles reach 2-ring vertices).
    if (!state.full) {
      const reachMask: Uint8Array = state.inReach!;
      for (let i: number = 0; i < moved.length; ++i) {
        const v: number = moved[i]!;
        if (v < 0 || v >= vertexCount || reachMask[v] !== 1) {
          state = buildFull();
          stamp = 0;
          break;
        }
      }
    }

    const {
      full,
      localOf,
      ring1Global,
      ring1Count,
      ring2Count,
      triVerts,
      triLocalVerts,
      fanStarts,
      fans,
      turned,
      turnedBuffer,
      stamps,
      accumulated,
    }: IScopedFan = state;

    let posed: Float64Array | null = state.posed;
    let posedStamps: Int32Array | null = state.posedStamps;
    if (pose !== undefined && posed === null) {
      posed = new Float64Array(3 * ring2Count);
      posedStamps = new Int32Array(ring2Count);
      state.posed = posed;
      state.posedStamps = posedStamps;
    }

    let turnedCount: number = 0;
    let minKey: number = vertexCount;
    let maxKey: number = -1;
    if (full) {
      for (let i: number = 0; i < moved.length; ++i) {
        const mv: number = moved[i]!;
        const fEnd: number = fanStarts[mv + 1]!;
        for (let q: number = fanStarts[mv]!; q < fEnd; ++q) {
          const tBase: number = 3 * fans[q]!;
          const u0: number = triVerts[tBase]!;
          if (turned[u0] === 0) {
            turned[u0] = 1;
            turnedBuffer[turnedCount++] = u0;
            if (u0 < minKey) minKey = u0;
            if (u0 > maxKey) maxKey = u0;
          }
          const u1: number = triVerts[tBase + 1]!;
          if (turned[u1] === 0) {
            turned[u1] = 1;
            turnedBuffer[turnedCount++] = u1;
            if (u1 < minKey) minKey = u1;
            if (u1 > maxKey) maxKey = u1;
          }
          const u2: number = triVerts[tBase + 2]!;
          if (turned[u2] === 0) {
            turned[u2] = 1;
            turnedBuffer[turnedCount++] = u2;
            if (u2 < minKey) minKey = u2;
            if (u2 > maxKey) maxKey = u2;
          }
        }
      }
    } else {
      const lMap: Int32Array = localOf!;
      const tLoc: Int32Array = triLocalVerts!;
      for (let i: number = 0; i < moved.length; ++i) {
        const lv: number = lMap[moved[i]!]!;
        const fEnd: number = fanStarts[lv + 1]!;
        for (let q: number = fanStarts[lv]!; q < fEnd; ++q) {
          const tBase: number = 3 * fans[q]!;
          const lu0: number = tLoc[tBase]!;
          if (turned[lu0] === 0) {
            turned[lu0] = 1;
            turnedBuffer[turnedCount++] = lu0;
            if (lu0 < minKey) minKey = lu0;
            if (lu0 > maxKey) maxKey = lu0;
          }
          const lu1: number = tLoc[tBase + 1]!;
          if (turned[lu1] === 0) {
            turned[lu1] = 1;
            turnedBuffer[turnedCount++] = lu1;
            if (lu1 < minKey) minKey = lu1;
            if (lu1 > maxKey) maxKey = lu1;
          }
          const lu2: number = tLoc[tBase + 2]!;
          if (turned[lu2] === 0) {
            turned[lu2] = 1;
            turnedBuffer[turnedCount++] = lu2;
            if (lu2 < minKey) minKey = lu2;
            if (lu2 > maxKey) maxKey = lu2;
          }
        }
      }
    }

    ++stamp;
    if (pose === undefined) {
      if (full) {
        for (let i: number = 0; i < turnedCount; ++i) {
          const u: number = turnedBuffer[i]!;
          const fEnd: number = fanStarts[u + 1]!;
          for (let q: number = fanStarts[u]!; q < fEnd; ++q) {
            const t: number = fans[q]!;
            if (stamps[t] === stamp) continue;
            stamps[t] = stamp;
            const tBase: number = 3 * t;
            const v0: number = triVerts[tBase]!;
            const v1: number = triVerts[tBase + 1]!;
            const v2: number = triVerts[tBase + 2]!;
            const o0: number = 3 * v0;
            const o1: number = 3 * v1;
            const o2: number = 3 * v2;
            const ax: number = meshPositions[o0]! + shift[o0]!;
            const ay: number = meshPositions[o0 + 1]! + shift[o0 + 1]!;
            const az: number = meshPositions[o0 + 2]! + shift[o0 + 2]!;
            const abx: number = meshPositions[o1]! + shift[o1]! - ax;
            const aby: number = meshPositions[o1 + 1]! + shift[o1 + 1]! - ay;
            const abz: number = meshPositions[o1 + 2]! + shift[o1 + 2]! - az;
            const acx: number = meshPositions[o2]! + shift[o2]! - ax;
            const acy: number = meshPositions[o2 + 1]! + shift[o2 + 1]! - ay;
            const acz: number = meshPositions[o2 + 2]! + shift[o2 + 2]! - az;
            const nx: number = aby * acz - abz * acy;
            const ny: number = abz * acx - abx * acz;
            const nz: number = abx * acy - aby * acx;
            if (turned[v0] === 1) {
              accumulated[o0] = accumulated[o0]! + nx;
              accumulated[o0 + 1] = accumulated[o0 + 1]! + ny;
              accumulated[o0 + 2] = accumulated[o0 + 2]! + nz;
            }
            if (turned[v1] === 1) {
              accumulated[o1] = accumulated[o1]! + nx;
              accumulated[o1 + 1] = accumulated[o1 + 1]! + ny;
              accumulated[o1 + 2] = accumulated[o1 + 2]! + nz;
            }
            if (turned[v2] === 1) {
              accumulated[o2] = accumulated[o2]! + nx;
              accumulated[o2 + 1] = accumulated[o2 + 1]! + ny;
              accumulated[o2 + 2] = accumulated[o2 + 2]! + nz;
            }
          }
        }
      } else {
        const tLoc: Int32Array = triLocalVerts!;
        for (let i: number = 0; i < turnedCount; ++i) {
          const lu: number = turnedBuffer[i]!;
          const fEnd: number = fanStarts[lu + 1]!;
          for (let q: number = fanStarts[lu]!; q < fEnd; ++q) {
            const t: number = fans[q]!;
            if (stamps[t] === stamp) continue;
            stamps[t] = stamp;
            const tBase: number = 3 * t;
            const v0: number = triVerts[tBase]!;
            const v1: number = triVerts[tBase + 1]!;
            const v2: number = triVerts[tBase + 2]!;
            const o0: number = 3 * v0;
            const o1: number = 3 * v1;
            const o2: number = 3 * v2;
            const ax: number = meshPositions[o0]! + shift[o0]!;
            const ay: number = meshPositions[o0 + 1]! + shift[o0 + 1]!;
            const az: number = meshPositions[o0 + 2]! + shift[o0 + 2]!;
            const abx: number = meshPositions[o1]! + shift[o1]! - ax;
            const aby: number = meshPositions[o1 + 1]! + shift[o1 + 1]! - ay;
            const abz: number = meshPositions[o1 + 2]! + shift[o1 + 2]! - az;
            const acx: number = meshPositions[o2]! + shift[o2]! - ax;
            const acy: number = meshPositions[o2 + 1]! + shift[o2 + 1]! - ay;
            const acz: number = meshPositions[o2 + 2]! + shift[o2 + 2]! - az;
            const nx: number = aby * acz - abz * acy;
            const ny: number = abz * acx - abx * acz;
            const nz: number = abx * acy - aby * acx;
            const l0: number = tLoc[tBase]!;
            if (l0 < ring1Count && turned[l0] === 1) {
              const ao: number = 3 * l0;
              accumulated[ao] = accumulated[ao]! + nx;
              accumulated[ao + 1] = accumulated[ao + 1]! + ny;
              accumulated[ao + 2] = accumulated[ao + 2]! + nz;
            }
            const l1: number = tLoc[tBase + 1]!;
            if (l1 < ring1Count && turned[l1] === 1) {
              const ao: number = 3 * l1;
              accumulated[ao] = accumulated[ao]! + nx;
              accumulated[ao + 1] = accumulated[ao + 1]! + ny;
              accumulated[ao + 2] = accumulated[ao + 2]! + nz;
            }
            const l2: number = tLoc[tBase + 2]!;
            if (l2 < ring1Count && turned[l2] === 1) {
              const ao: number = 3 * l2;
              accumulated[ao] = accumulated[ao]! + nx;
              accumulated[ao + 1] = accumulated[ao + 1]! + ny;
              accumulated[ao + 2] = accumulated[ao + 2]! + nz;
            }
          }
        }
      }
    } else if (full) {
      const pBuf: Float64Array = posed!;
      const pStamps: Int32Array = posedStamps!;
      const poseAt = pose.at;
      for (let i: number = 0; i < turnedCount; ++i) {
        const u: number = turnedBuffer[i]!;
        const fEnd: number = fanStarts[u + 1]!;
        for (let q: number = fanStarts[u]!; q < fEnd; ++q) {
          const t: number = fans[q]!;
          if (stamps[t] === stamp) continue;
          stamps[t] = stamp;
          const tBase: number = 3 * t;
          const v0: number = triVerts[tBase]!;
          const v1: number = triVerts[tBase + 1]!;
          const v2: number = triVerts[tBase + 2]!;
          const lo0: number = 3 * v0;
          let ax: number;
          let ay: number;
          let az: number;
          if (pStamps[v0] !== stamp) {
            pStamps[v0] = stamp;
            poseAt(v0, a);
            ax = a[0]!;
            ay = a[1]!;
            az = a[2]!;
            pBuf[lo0] = ax;
            pBuf[lo0 + 1] = ay;
            pBuf[lo0 + 2] = az;
          } else {
            ax = pBuf[lo0]!;
            ay = pBuf[lo0 + 1]!;
            az = pBuf[lo0 + 2]!;
          }
          const lo1: number = 3 * v1;
          let bx: number;
          let by: number;
          let bz: number;
          if (pStamps[v1] !== stamp) {
            pStamps[v1] = stamp;
            poseAt(v1, b);
            bx = b[0]!;
            by = b[1]!;
            bz = b[2]!;
            pBuf[lo1] = bx;
            pBuf[lo1 + 1] = by;
            pBuf[lo1 + 2] = bz;
          } else {
            bx = pBuf[lo1]!;
            by = pBuf[lo1 + 1]!;
            bz = pBuf[lo1 + 2]!;
          }
          const lo2: number = 3 * v2;
          let cx: number;
          let cy: number;
          let cz: number;
          if (pStamps[v2] !== stamp) {
            pStamps[v2] = stamp;
            poseAt(v2, c);
            cx = c[0]!;
            cy = c[1]!;
            cz = c[2]!;
            pBuf[lo2] = cx;
            pBuf[lo2 + 1] = cy;
            pBuf[lo2 + 2] = cz;
          } else {
            cx = pBuf[lo2]!;
            cy = pBuf[lo2 + 1]!;
            cz = pBuf[lo2 + 2]!;
          }
          const abx: number = bx - ax;
          const aby: number = by - ay;
          const abz: number = bz - az;
          const acx: number = cx - ax;
          const acy: number = cy - ay;
          const acz: number = cz - az;
          const nx: number = aby * acz - abz * acy;
          const ny: number = abz * acx - abx * acz;
          const nz: number = abx * acy - aby * acx;
          if (turned[v0] === 1) {
            accumulated[lo0] = accumulated[lo0]! + nx;
            accumulated[lo0 + 1] = accumulated[lo0 + 1]! + ny;
            accumulated[lo0 + 2] = accumulated[lo0 + 2]! + nz;
          }
          if (turned[v1] === 1) {
            accumulated[lo1] = accumulated[lo1]! + nx;
            accumulated[lo1 + 1] = accumulated[lo1 + 1]! + ny;
            accumulated[lo1 + 2] = accumulated[lo1 + 2]! + nz;
          }
          if (turned[v2] === 1) {
            accumulated[lo2] = accumulated[lo2]! + nx;
            accumulated[lo2 + 1] = accumulated[lo2 + 1]! + ny;
            accumulated[lo2 + 2] = accumulated[lo2 + 2]! + nz;
          }
        }
      }
    } else {
      const pBuf: Float64Array = posed!;
      const pStamps: Int32Array = posedStamps!;
      const tLoc: Int32Array = triLocalVerts!;
      const poseAt = pose.at;
      for (let i: number = 0; i < turnedCount; ++i) {
        const lu: number = turnedBuffer[i]!;
        const fEnd: number = fanStarts[lu + 1]!;
        for (let q: number = fanStarts[lu]!; q < fEnd; ++q) {
          const t: number = fans[q]!;
          if (stamps[t] === stamp) continue;
          stamps[t] = stamp;
          const tBase: number = 3 * t;
          const v0: number = triVerts[tBase]!;
          const v1: number = triVerts[tBase + 1]!;
          const v2: number = triVerts[tBase + 2]!;
          const l0: number = tLoc[tBase]!;
          const l1: number = tLoc[tBase + 1]!;
          const l2: number = tLoc[tBase + 2]!;
          const lo0: number = 3 * l0;
          let ax: number;
          let ay: number;
          let az: number;
          if (pStamps[l0] !== stamp) {
            pStamps[l0] = stamp;
            poseAt(v0, a);
            ax = a[0]!;
            ay = a[1]!;
            az = a[2]!;
            pBuf[lo0] = ax;
            pBuf[lo0 + 1] = ay;
            pBuf[lo0 + 2] = az;
          } else {
            ax = pBuf[lo0]!;
            ay = pBuf[lo0 + 1]!;
            az = pBuf[lo0 + 2]!;
          }
          const lo1: number = 3 * l1;
          let bx: number;
          let by: number;
          let bz: number;
          if (pStamps[l1] !== stamp) {
            pStamps[l1] = stamp;
            poseAt(v1, b);
            bx = b[0]!;
            by = b[1]!;
            bz = b[2]!;
            pBuf[lo1] = bx;
            pBuf[lo1 + 1] = by;
            pBuf[lo1 + 2] = bz;
          } else {
            bx = pBuf[lo1]!;
            by = pBuf[lo1 + 1]!;
            bz = pBuf[lo1 + 2]!;
          }
          const lo2: number = 3 * l2;
          let cx: number;
          let cy: number;
          let cz: number;
          if (pStamps[l2] !== stamp) {
            pStamps[l2] = stamp;
            poseAt(v2, c);
            cx = c[0]!;
            cy = c[1]!;
            cz = c[2]!;
            pBuf[lo2] = cx;
            pBuf[lo2 + 1] = cy;
            pBuf[lo2 + 2] = cz;
          } else {
            cx = pBuf[lo2]!;
            cy = pBuf[lo2 + 1]!;
            cz = pBuf[lo2 + 2]!;
          }
          const abx: number = bx - ax;
          const aby: number = by - ay;
          const abz: number = bz - az;
          const acx: number = cx - ax;
          const acy: number = cy - ay;
          const acz: number = cz - az;
          const nx: number = aby * acz - abz * acy;
          const ny: number = abz * acx - abx * acz;
          const nz: number = abx * acy - aby * acx;
          if (l0 < ring1Count && turned[l0] === 1) {
            accumulated[lo0] = accumulated[lo0]! + nx;
            accumulated[lo0 + 1] = accumulated[lo0 + 1]! + ny;
            accumulated[lo0 + 2] = accumulated[lo0 + 2]! + nz;
          }
          if (l1 < ring1Count && turned[l1] === 1) {
            accumulated[lo1] = accumulated[lo1]! + nx;
            accumulated[lo1 + 1] = accumulated[lo1 + 1]! + ny;
            accumulated[lo1 + 2] = accumulated[lo1 + 2]! + nz;
          }
          if (l2 < ring1Count && turned[l2] === 1) {
            accumulated[lo2] = accumulated[lo2]! + nx;
            accumulated[lo2 + 1] = accumulated[lo2 + 1]! + ny;
            accumulated[lo2 + 2] = accumulated[lo2 + 2]! + nz;
          }
        }
      }
    }

    const denseScan: boolean =
      turnedCount > 1 && maxKey - minKey + 1 <= turnedCount * 4;
    const indices: number[] = new Array<number>(turnedCount);
    const positions: number[] = new Array<number>(3 * turnedCount);
    const normals: number[] = new Array<number>(3 * turnedCount);
    if (pose === undefined && full) {
      if (denseScan) {
        let r: number = 0;
        for (let v: number = minKey; v <= maxKey; ++v) {
          if (turned[v] === 0) continue;
          turned[v] = 0;
          indices[r] = v;
          const vOff: number = 3 * v;
          const x: number = accumulated[vOff]!;
          const y: number = accumulated[vOff + 1]!;
          const z: number = accumulated[vOff + 2]!;
          accumulated[vOff] = 0;
          accumulated[vOff + 1] = 0;
          accumulated[vOff + 2] = 0;
          const length: number = Math.hypot(x, y, z);
          const rOff: number = 3 * r;
          positions[rOff] = shift[vOff]!;
          positions[rOff + 1] = shift[vOff + 1]!;
          positions[rOff + 2] = shift[vOff + 2]!;
          if (length > 1e-12) {
            const inv: number = 1 / length;
            normals[rOff] = x * inv - meshNormals[vOff]!;
            normals[rOff + 1] = y * inv - meshNormals[vOff + 1]!;
            normals[rOff + 2] = z * inv - meshNormals[vOff + 2]!;
          } else {
            normals[rOff] = 0;
            normals[rOff + 1] = 0;
            normals[rOff + 2] = 0;
          }
          ++r;
        }
      } else {
        if (turnedCount > 1) turnedBuffer.subarray(0, turnedCount).sort();
        for (let r: number = 0; r < turnedCount; ++r) {
          const v: number = turnedBuffer[r]!;
          indices[r] = v;
          const vOff: number = 3 * v;
          const x: number = accumulated[vOff]!;
          const y: number = accumulated[vOff + 1]!;
          const z: number = accumulated[vOff + 2]!;
          accumulated[vOff] = 0;
          accumulated[vOff + 1] = 0;
          accumulated[vOff + 2] = 0;
          turned[v] = 0;
          const length: number = Math.hypot(x, y, z);
          const rOff: number = 3 * r;
          positions[rOff] = shift[vOff]!;
          positions[rOff + 1] = shift[vOff + 1]!;
          positions[rOff + 2] = shift[vOff + 2]!;
          if (length > 1e-12) {
            const inv: number = 1 / length;
            normals[rOff] = x * inv - meshNormals[vOff]!;
            normals[rOff + 1] = y * inv - meshNormals[vOff + 1]!;
            normals[rOff + 2] = z * inv - meshNormals[vOff + 2]!;
          } else {
            normals[rOff] = 0;
            normals[rOff + 1] = 0;
            normals[rOff + 2] = 0;
          }
        }
      }
      return { indices, positions, normals };
    }
    if (turnedCount > 1) {
      if (denseScan) {
        let out: number = 0;
        for (let k: number = minKey; k <= maxKey; ++k)
          if (turned[k] === 1) turnedBuffer[out++] = k;
      } else {
        turnedBuffer.subarray(0, turnedCount).sort();
      }
    }
    if (pose === undefined) {
      const rGlobal: Int32Array = ring1Global!;
      for (let r: number = 0; r < turnedCount; ++r) {
        const lv: number = turnedBuffer[r]!;
        const v: number = rGlobal[lv]!;
        indices[r] = v;
        const ao: number = 3 * lv;
        const x: number = accumulated[ao]!;
        const y: number = accumulated[ao + 1]!;
        const z: number = accumulated[ao + 2]!;
        accumulated[ao] = 0;
        accumulated[ao + 1] = 0;
        accumulated[ao + 2] = 0;
        turned[lv] = 0;
        const length: number = Math.hypot(x, y, z);
        const rOff: number = 3 * r;
        const vOff: number = 3 * v;
        positions[rOff] = shift[vOff]!;
        positions[rOff + 1] = shift[vOff + 1]!;
        positions[rOff + 2] = shift[vOff + 2]!;
        if (length > 1e-12) {
          const inv: number = 1 / length;
          normals[rOff] = x * inv - meshNormals[vOff]!;
          normals[rOff + 1] = y * inv - meshNormals[vOff + 1]!;
          normals[rOff + 2] = z * inv - meshNormals[vOff + 2]!;
        } else {
          normals[rOff] = 0;
          normals[rOff + 1] = 0;
          normals[rOff + 2] = 0;
        }
      }
    } else {
      const rGlobal: Int32Array | null = ring1Global;
      const poseBack = pose.back;
      for (let r: number = 0; r < turnedCount; ++r) {
        const key: number = turnedBuffer[r]!;
        const lv: number = key;
        const v: number = full ? key : rGlobal![key]!;
        indices[r] = v;
        const ao: number = 3 * lv;
        const sx: number = accumulated[ao]!;
        const sy: number = accumulated[ao + 1]!;
        const sz: number = accumulated[ao + 2]!;
        accumulated[ao] = 0;
        accumulated[ao + 1] = 0;
        accumulated[ao + 2] = 0;
        turned[lv] = 0;
        sum[0] = sx;
        sum[1] = sy;
        sum[2] = sz;
        poseBack(v, sum, a);
        const x: number = a[0]!;
        const y: number = a[1]!;
        const z: number = a[2]!;
        const length: number = Math.hypot(x, y, z);
        const rOff: number = 3 * r;
        const vOff: number = 3 * v;
        positions[rOff] = shift[vOff]!;
        positions[rOff + 1] = shift[vOff + 1]!;
        positions[rOff + 2] = shift[vOff + 2]!;
        if (length > 1e-12) {
          const inv: number = 1 / length;
          normals[rOff] = x * inv - meshNormals[vOff]!;
          normals[rOff + 1] = y * inv - meshNormals[vOff + 1]!;
          normals[rOff + 2] = z * inv - meshNormals[vOff + 2]!;
        } else {
          normals[rOff] = 0;
          normals[rOff + 1] = 0;
          normals[rOff + 2] = 0;
        }
      }
    }
    return { indices, positions, normals };
  };
}
