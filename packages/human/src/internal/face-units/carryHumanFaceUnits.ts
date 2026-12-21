import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import type { IHumanThinPlateSpline } from "../thin-plate-spline/IHumanThinPlateSpline";
import type { IHumanFaceUnits } from "./IHumanFaceUnits";
import type { IHumanFaceUnitsBinding } from "./IHumanFaceUnitsBinding";
import type { IHumanFaceUnitsFollowers } from "./IHumanFaceUnitsFollowers";
import type { IHumanFaceUnitsSubdivision } from "./IHumanFaceUnitsSubdivision";

/**
 * Carry HM08's face targets onto a prepared skin through a binding, as MPFB2's
 * `FaceService.interpolate_targets` carries shape keys to a proxy: each
 * target's shifts are subdivided with the region (`subdivideHumanFaceUnits`),
 * and a bound vertex takes the weighted sum of its subdivided vertices'
 * shifts, here turned by
 * the matrix `A` of the thin-plate spline's affine part,
 * `delta(v) = A * sum_i w_i delta_i`, so a shift follows the stretch and turn
 * the whole face shares. The spline's kernel bends the map to a point at each
 * landmark, so its local derivative jumps there, most at the lips, where a
 * person's lips differ most from HM08's; a shift turned by it would kink
 * beside every landmark.
 *
 * Coincident skin vertices, the seam copies, take their mean shift so a seam
 * moves as one point. A follower then takes the weighted sum of its leaders'
 * shifts. Shifts below 1e-5 m are dropped, MPFB2's
 * `SIGNIFICANT_SHIFT_MINIMUM` of 0.0001 HM08 units, and each target stores
 * its sparse displacement (#5086). A finished target also stores the
 * affected normal fan (`prepareHumanSkinTargetShape`).
 *
 * Reference: MakeHuman community, MPFB2 `d9648f3257`,
 * `src/mpfb/services/faceservice.py` (GPL-3, read as an algorithm only):
 * `interpolate_targets`.
 *
 * @param units HM08's targets and region.
 * @param subdivision HM08's region subdivided.
 * @param binding The skin's face vertices bound to the warped region.
 * @param followers Rim followers or null for an independently solved lining.
 * @param spline The thin-plate spline from HM08's landmarks to the skin's.
 * @param coincident The first coincident vertex of each skin vertex.
 * @param shape Stores a target of the skin from its shifts
 *   (`prepareHumanSkinTargetShape`). Omit when another stage computes
 *   normals after solving the final surface.
 * @param keep Which targets to carry, by name; all when omitted.
 * @returns One skin target per carried source target, in the source's order,
 *   named by it; a target that moves no vertex is omitted.
 */
export function carryHumanFaceUnits(
  units: IHumanFaceUnits,
  subdivision: IHumanFaceUnitsSubdivision,
  binding: IHumanFaceUnitsBinding,
  followers: IHumanFaceUnitsFollowers | null,
  spline: IHumanThinPlateSpline,
  coincident: Int32Array,
  shape?: (
    shift: Float64Array,
    moved: readonly number[],
  ) => { indices: number[]; positions: number[]; normals: number[] },
  keep?: (name: string) => boolean,
): IAutoMovieMeshMorphTarget[] {
  const count: number = binding.vertices.length;
  const vertexCount: number = coincident.length;
  const linear: readonly number[] = spline.linear;
  const l00: number = linear[0]!;
  const l01: number = linear[1]!;
  const l02: number = linear[2]!;
  const l10: number = linear[3]!;
  const l11: number = linear[4]!;
  const l12: number = linear[5]!;
  const l20: number = linear[6]!;
  const l21: number = linear[7]!;
  const l22: number = linear[8]!;

  // Detect whether every bound vertex is a unique canonical vertex so the
  // common registered-skin path skips building coincident-group tables.
  const bVertices: Int32Array = binding.vertices;
  let identityCoincident: boolean = true;
  for (let n: number = 0; n < count; ++n) {
    const v: number = bVertices[n]!;
    if (coincident[v] !== v || (n > 0 && v <= bVertices[n - 1]!)) {
      identityCoincident = false;
      break;
    }
  }

  let groupOf: Int32Array | null = null;
  let groupCount: number = count;
  let mobility: Float64Array | null = null;
  let groupStarts: Int32Array | null = null;
  let groupMembers: Int32Array | null = null;
  if (!identityCoincident) {
    // Coincident groups among the bound vertices using a flat Int32Array map.
    groupOf = new Int32Array(count);
    const groupByFirst: Int32Array = new Int32Array(vertexCount).fill(-1);
    let nextGroup: number = 0;
    for (let n: number = 0; n < count; ++n) {
      const first: number = coincident[bVertices[n]!]!;
      let g: number = groupByFirst[first]!;
      if (g === -1) {
        g = nextGroup++;
        groupByFirst[first] = g;
      }
      groupOf[n] = g;
    }
    groupCount = nextGroup;
    // A fixed side of a seam fixes every copy. Apply the same share to
    // all incident targets before recomputing their displaced normals.
    mobility = new Float64Array(groupCount).fill(1);
    if (binding.mobility !== undefined) {
      for (let n: number = 0; n < count; ++n) {
        const g: number = groupOf[n]!;
        const m: number = binding.mobility[n]!;
        if (m < mobility[g]!) mobility[g] = m;
      }
    }
    groupStarts = new Int32Array(groupCount + 1);
    for (let n: number = 0; n < count; ++n) {
      const idx: number = groupOf[n]! + 1;
      groupStarts[idx] = groupStarts[idx]! + 1;
    }
    for (let g: number = 0; g < groupCount; ++g)
      groupStarts[g + 1] = groupStarts[g + 1]! + groupStarts[g]!;
    groupMembers = new Int32Array(count);
    const groupNext: Int32Array = groupStarts.slice(0, groupCount);
    for (let n: number = 0; n < count; ++n) {
      const g: number = groupOf[n]!;
      const pos: number = groupNext[g]!;
      groupNext[g] = pos + 1;
      groupMembers[pos] = n;
    }
  }
  const directMobility: Float64Array | undefined = identityCoincident
    ? binding.mobility
    : undefined;

  // Each subdivided vertex's binding entries, so a target visits only the
  // bound vertices its moved vertices reach. Build this first so the stencil
  // transpose below skips subdivided vertices that no bound vertex references.
  const sourceCount: number = subdivision.vertexCount;
  const entryCount: number = binding.starts[count]!;
  const bySourceStarts: Int32Array = new Int32Array(sourceCount + 1);
  for (let k: number = 0; k < entryCount; ++k) {
    const idx: number = binding.sources[k]! + 1;
    bySourceStarts[idx] = bySourceStarts[idx]! + 1;
  }
  for (let u: number = 0; u < sourceCount; ++u)
    bySourceStarts[u + 1] = bySourceStarts[u + 1]! + bySourceStarts[u]!;
  const bySourceVertex: Int32Array = new Int32Array(entryCount);
  const bySourceWeight: Float64Array = new Float64Array(entryCount);
  const sourceNext: Int32Array = bySourceStarts.slice(0, sourceCount);
  for (let n: number = 0; n < count; ++n) {
    const end: number = binding.starts[n + 1]!;
    for (let k: number = binding.starts[n]!; k < end; ++k) {
      const src: number = binding.sources[k]!;
      const at: number = sourceNext[src]!;
      sourceNext[src] = at + 1;
      bySourceVertex[at] = n;
      bySourceWeight[at] = binding.weights[k]!;
    }
  }

  // Each region vertex's stencil entries restricted to subdivided vertices
  // that at least one bound skin vertex references, preserving exact
  // accumulation order on every bound vertex while skipping unbound stencils.
  const { stencilStarts, stencilSources, stencilWeights } = subdivision;
  const spreadStarts: Int32Array = new Int32Array(units.vertexCount + 1);
  for (let v: number = 0; v < sourceCount; ++v) {
    if (bySourceStarts[v + 1] === bySourceStarts[v]) continue;
    const end: number = stencilStarts[v + 1]!;
    for (let k: number = stencilStarts[v]!; k < end; ++k) {
      const idx: number = stencilSources[k]! + 1;
      spreadStarts[idx] = spreadStarts[idx]! + 1;
    }
  }
  for (let u: number = 0; u < units.vertexCount; ++u)
    spreadStarts[u + 1] = spreadStarts[u + 1]! + spreadStarts[u]!;
  const spreadTotal: number = spreadStarts[units.vertexCount]!;
  const spreadVertex: Int32Array = new Int32Array(spreadTotal);
  const spreadWeight: Float64Array = new Float64Array(spreadTotal);
  const spreadNext: Int32Array = spreadStarts.slice(0, units.vertexCount);
  for (let v: number = 0; v < sourceCount; ++v) {
    if (bySourceStarts[v + 1] === bySourceStarts[v]) continue;
    const end: number = stencilStarts[v + 1]!;
    for (let k: number = stencilStarts[v]!; k < end; ++k) {
      const src: number = stencilSources[k]!;
      const at: number = spreadNext[src]!;
      spreadNext[src] = at + 1;
      spreadVertex[at] = v;
      spreadWeight[at] = stencilWeights[k]!;
    }
  }

  const spread: Float64Array = new Float64Array(3 * sourceCount);
  const spreadMarks: Uint8Array = new Uint8Array(sourceCount);
  const spreadVertices: Int32Array = new Int32Array(sourceCount);
  const carried: Float64Array = new Float64Array(3 * count);
  const reached: Uint8Array = new Uint8Array(count);
  const reachedVertices: Int32Array = new Int32Array(count);
  const sums: Float64Array | null = identityCoincident
    ? null
    : new Float64Array(3 * groupCount);
  const grouped: Uint8Array | null = identityCoincident
    ? null
    : new Uint8Array(groupCount);
  const groups: Int32Array | null = identityCoincident
    ? null
    : new Int32Array(groupCount);
  // Skip the whole-body 3 * vertexCount shift buffer when neither `shape` nor
  // `followers` reads global vertex offsets.
  const needGlobalShift: boolean = shape !== undefined || followers !== null;
  const shift: Float64Array | null = needGlobalShift
    ? new Float64Array(3 * vertexCount)
    : null;
  const targets: IAutoMovieMeshMorphTarget[] = [];

  for (const target of units.targets) {
    if (keep !== undefined && !keep(target.name)) continue;
    // Spread each moved region vertex's shift over the subdivided vertices.
    let spreadCount: number = 0;
    const tIndices: Uint16Array = target.indices;
    const tDeltas: Float32Array = target.deltas;
    for (let r: number = 0; r < tIndices.length; ++r) {
      const u: number = tIndices[r]!;
      const dOff: number = 3 * r;
      const x: number = tDeltas[dOff]!;
      const y: number = tDeltas[dOff + 1]!;
      const z: number = tDeltas[dOff + 2]!;
      const end: number = spreadStarts[u + 1]!;
      for (let k: number = spreadStarts[u]!; k < end; ++k) {
        const v: number = spreadVertex[k]!;
        const w: number = spreadWeight[k]!;
        if (spreadMarks[v] === 0) {
          spreadMarks[v] = 1;
          spreadVertices[spreadCount++] = v;
        }
        const sOff: number = 3 * v;
        spread[sOff] = spread[sOff]! + w * x;
        spread[sOff + 1] = spread[sOff + 1]! + w * y;
        spread[sOff + 2] = spread[sOff + 2]! + w * z;
      }
    }
    // Carry each subdivided shift to the bound vertices it reaches.
    let reachedCount: number = 0;
    for (let i: number = 0; i < spreadCount; ++i) {
      const u: number = spreadVertices[i]!;
      const sOff: number = 3 * u;
      const x: number = spread[sOff]!;
      const y: number = spread[sOff + 1]!;
      const z: number = spread[sOff + 2]!;
      spread[sOff] = 0;
      spread[sOff + 1] = 0;
      spread[sOff + 2] = 0;
      spreadMarks[u] = 0;
      const end: number = bySourceStarts[u + 1]!;
      for (let k: number = bySourceStarts[u]!; k < end; ++k) {
        const n: number = bySourceVertex[k]!;
        const w: number = bySourceWeight[k]!;
        if (reached[n] === 0) {
          reached[n] = 1;
          reachedVertices[reachedCount++] = n;
        }
        const cOff: number = 3 * n;
        carried[cOff] = carried[cOff]! + w * x;
        carried[cOff + 1] = carried[cOff + 1]! + w * y;
        carried[cOff + 2] = carried[cOff + 2]! + w * z;
      }
    }

    if (identityCoincident && shift === null) {
      const movedVertices: number[] = [];
      const positions: number[] = [];
      if (directMobility !== undefined) {
        for (let i: number = 0; i < reachedCount; ++i) {
          const n: number = reachedVertices[i]!;
          const cOff: number = 3 * n;
          const sx: number = carried[cOff]!;
          const sy: number = carried[cOff + 1]!;
          const sz: number = carried[cOff + 2]!;
          carried[cOff] = 0;
          carried[cOff + 1] = 0;
          carried[cOff + 2] = 0;
          reached[n] = 0;
          const mob: number = directMobility[n]!;
          const dx: number = (l00 * sx + l01 * sy + l02 * sz) * mob;
          const dy: number = (l10 * sx + l11 * sy + l12 * sz) * mob;
          const dz: number = (l20 * sx + l21 * sy + l22 * sz) * mob;
          if (dx * dx + dy * dy + dz * dz < 1e-10) continue;
          movedVertices.push(bVertices[n]!);
          positions.push(dx, dy, dz);
        }
      } else {
        for (let i: number = 0; i < reachedCount; ++i) {
          const n: number = reachedVertices[i]!;
          const cOff: number = 3 * n;
          const sx: number = carried[cOff]!;
          const sy: number = carried[cOff + 1]!;
          const sz: number = carried[cOff + 2]!;
          carried[cOff] = 0;
          carried[cOff + 1] = 0;
          carried[cOff + 2] = 0;
          reached[n] = 0;
          const dx: number = l00 * sx + l01 * sy + l02 * sz;
          const dy: number = l10 * sx + l11 * sy + l12 * sz;
          const dz: number = l20 * sx + l21 * sy + l22 * sz;
          if (dx * dx + dy * dy + dz * dz < 1e-10) continue;
          movedVertices.push(bVertices[n]!);
          positions.push(dx, dy, dz);
        }
      }
      if (movedVertices.length === 0) continue;
      targets.push({
        name: target.name,
        indices: movedVertices,
        positions,
        normals: null,
      });
      continue;
    }

    if (identityCoincident && shift !== null) {
      const movedVertices: number[] = [];
      for (let i: number = 0; i < reachedCount; ++i) {
        const n: number = reachedVertices[i]!;
        const cOff: number = 3 * n;
        const sx: number = carried[cOff]!;
        const sy: number = carried[cOff + 1]!;
        const sz: number = carried[cOff + 2]!;
        carried[cOff] = 0;
        carried[cOff + 1] = 0;
        carried[cOff + 2] = 0;
        reached[n] = 0;
        const mob: number =
          directMobility === undefined ? 1 : directMobility[n]!;
        const dx: number = (l00 * sx + l01 * sy + l02 * sz) * mob;
        const dy: number = (l10 * sx + l11 * sy + l12 * sz) * mob;
        const dz: number = (l20 * sx + l21 * sy + l22 * sz) * mob;
        if (dx * dx + dy * dy + dz * dz < 1e-10) continue;
        const v: number = bVertices[n]!;
        const vOff: number = 3 * v;
        shift[vOff] = dx;
        shift[vOff + 1] = dy;
        shift[vOff + 2] = dz;
        movedVertices.push(v);
      }
      if (followers !== null) {
        const fVerts: Int32Array = followers.vertices;
        const fStarts: Int32Array = followers.starts;
        const fLeaders: Int32Array = followers.leaders;
        const fWeights: Float64Array = followers.weights;
        for (let n: number = 0; n < fVerts.length; ++n) {
          const v: number = fVerts[n]!;
          let dx: number = 0;
          let dy: number = 0;
          let dz: number = 0;
          const end: number = fStarts[n + 1]!;
          for (let k: number = fStarts[n]!; k < end; ++k) {
            const leaderOff: number = 3 * fLeaders[k]!;
            const w: number = fWeights[k]!;
            dx += w * shift[leaderOff]!;
            dy += w * shift[leaderOff + 1]!;
            dz += w * shift[leaderOff + 2]!;
          }
          if (dx * dx + dy * dy + dz * dz < 1e-10) continue;
          const vOff: number = 3 * v;
          shift[vOff] = dx;
          shift[vOff + 1] = dy;
          shift[vOff + 2] = dz;
          movedVertices.push(v);
        }
      }
      if (movedVertices.length === 0) continue;
      if (shape !== undefined) {
        targets.push({ name: target.name, ...shape(shift, movedVertices) });
      } else {
        const positions: number[] = new Array<number>(3 * movedVertices.length);
        for (let i: number = 0; i < movedVertices.length; ++i) {
          const vOff: number = 3 * movedVertices[i]!;
          const pOff: number = 3 * i;
          positions[pOff] = shift[vOff]!;
          positions[pOff + 1] = shift[vOff + 1]!;
          positions[pOff + 2] = shift[vOff + 2]!;
        }
        targets.push({
          name: target.name,
          indices: movedVertices,
          positions,
          normals: null,
        });
      }
      for (let i: number = 0; i < movedVertices.length; ++i) {
        const vOff: number = 3 * movedVertices[i]!;
        shift[vOff] = 0;
        shift[vOff + 1] = 0;
        shift[vOff + 2] = 0;
      }
      continue;
    }

    // Turn by the spline's affine part, then average over coincident copies.
    let touchedGroups: number = 0;
    for (let i: number = 0; i < reachedCount; ++i) {
      const n: number = reachedVertices[i]!;
      const cOff: number = 3 * n;
      const sx: number = carried[cOff]!;
      const sy: number = carried[cOff + 1]!;
      const sz: number = carried[cOff + 2]!;
      carried[cOff] = 0;
      carried[cOff + 1] = 0;
      carried[cOff + 2] = 0;
      reached[n] = 0;
      const g: number = groupOf![n]!;
      if (grouped![g] === 0) {
        grouped![g] = 1;
        groups![touchedGroups++] = g;
      }
      const gOff: number = 3 * g;
      sums![gOff] = sums![gOff]! + l00 * sx + l01 * sy + l02 * sz;
      sums![gOff + 1] = sums![gOff + 1]! + l10 * sx + l11 * sy + l12 * sz;
      sums![gOff + 2] = sums![gOff + 2]! + l20 * sx + l21 * sy + l22 * sz;
    }

    if (shift === null) {
      const movedVertices: number[] = [];
      const positions: number[] = [];
      for (let i: number = 0; i < touchedGroups; ++i) {
        const g: number = groups![i]!;
        const gStart: number = groupStarts![g]!;
        const gEnd: number = groupStarts![g + 1]!;
        const size: number = gEnd - gStart;
        const gOff: number = 3 * g;
        const mob: number = mobility![g]!;
        const dx: number = (sums![gOff]! * mob) / size;
        const dy: number = (sums![gOff + 1]! * mob) / size;
        const dz: number = (sums![gOff + 2]! * mob) / size;
        sums![gOff] = 0;
        sums![gOff + 1] = 0;
        sums![gOff + 2] = 0;
        grouped![g] = 0;
        if (dx * dx + dy * dy + dz * dz < 1e-10) continue;
        for (let q: number = gStart; q < gEnd; ++q) {
          movedVertices.push(bVertices[groupMembers![q]!]!);
          positions.push(dx, dy, dz);
        }
      }
      if (movedVertices.length === 0) continue;
      targets.push({
        name: target.name,
        indices: movedVertices,
        positions,
        normals: null,
      });
      continue;
    }

    const movedVertices: number[] = [];
    for (let i: number = 0; i < touchedGroups; ++i) {
      const g: number = groups![i]!;
      const gStart: number = groupStarts![g]!;
      const gEnd: number = groupStarts![g + 1]!;
      const size: number = gEnd - gStart;
      const gOff: number = 3 * g;
      const mob: number = mobility![g]!;
      const dx: number = (sums![gOff]! * mob) / size;
      const dy: number = (sums![gOff + 1]! * mob) / size;
      const dz: number = (sums![gOff + 2]! * mob) / size;
      sums![gOff] = 0;
      sums![gOff + 1] = 0;
      sums![gOff + 2] = 0;
      grouped![g] = 0;
      if (dx * dx + dy * dy + dz * dz < 1e-10) continue;
      for (let q: number = gStart; q < gEnd; ++q) {
        const v: number = bVertices[groupMembers![q]!]!;
        const vOff: number = 3 * v;
        shift[vOff] = dx;
        shift[vOff + 1] = dy;
        shift[vOff + 2] = dz;
        movedVertices.push(v);
      }
    }
    if (followers !== null) {
      const fVerts: Int32Array = followers.vertices;
      const fStarts: Int32Array = followers.starts;
      const fLeaders: Int32Array = followers.leaders;
      const fWeights: Float64Array = followers.weights;
      for (let n: number = 0; n < fVerts.length; ++n) {
        const v: number = fVerts[n]!;
        let dx: number = 0;
        let dy: number = 0;
        let dz: number = 0;
        const end: number = fStarts[n + 1]!;
        for (let k: number = fStarts[n]!; k < end; ++k) {
          const leaderOff: number = 3 * fLeaders[k]!;
          const w: number = fWeights[k]!;
          dx += w * shift[leaderOff]!;
          dy += w * shift[leaderOff + 1]!;
          dz += w * shift[leaderOff + 2]!;
        }
        if (dx * dx + dy * dy + dz * dz < 1e-10) continue;
        const vOff: number = 3 * v;
        shift[vOff] = dx;
        shift[vOff + 1] = dy;
        shift[vOff + 2] = dz;
        movedVertices.push(v);
      }
    }
    if (movedVertices.length === 0) continue;

    if (shape !== undefined) {
      targets.push({ name: target.name, ...shape(shift, movedVertices) });
    } else {
      const positions: number[] = new Array<number>(3 * movedVertices.length);
      for (let i: number = 0; i < movedVertices.length; ++i) {
        const vOff: number = 3 * movedVertices[i]!;
        const pOff: number = 3 * i;
        positions[pOff] = shift[vOff]!;
        positions[pOff + 1] = shift[vOff + 1]!;
        positions[pOff + 2] = shift[vOff + 2]!;
      }
      targets.push({
        name: target.name,
        indices: movedVertices,
        positions,
        normals: null,
      });
    }

    // Clear the target's shifts.
    for (let i: number = 0; i < movedVertices.length; ++i) {
      const vOff: number = 3 * movedVertices[i]!;
      shift[vOff] = 0;
      shift[vOff + 1] = 0;
      shift[vOff + 2] = 0;
    }
  }
  return targets;
}
