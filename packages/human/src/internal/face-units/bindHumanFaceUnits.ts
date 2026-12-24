import { shareHumanTemplateTriangle } from "../body-weights/shareHumanTemplateTriangle";
import type { IHumanTongueLiningQuery } from "../skin-rig/IHumanTongueLiningQuery";
import { prepareHumanTongueLiningQuery } from "../skin-rig/prepareHumanTongueLiningQuery";
import type { IHumanFaceUnits } from "./IHumanFaceUnits";
import type { IHumanFaceUnitsBinding } from "./IHumanFaceUnitsBinding";
import type { IHumanFaceUnitsSubdivision } from "./IHumanFaceUnitsSubdivision";

/**
 * Bind each face vertex of a prepared skin to HM08's region laid on it.
 *
 * A vertex takes its closest point of the region and that point's barycentric
 * shares of its triangle, as SOMA-X carries a surface onto another
 * (`soma/geometry/barycentric_interp.py` `BarycentricInterpolator`,
 * 01ab5b5, Apache-2.0) and MPFB2 binds a proxy to its base mesh
 * (`src/mpfb/entities/clothes/vertexmatch.py`, d9648f3, GPL-3, read as an
 * algorithm only). The point's triangle must not face away from the skin,
 * the compatible closest point of Rusinkiewicz and Levoy 2001
 * (doi:10.1109/IM.2001.924423). A nostril's wall then does not take the
 * opposite one.
 *
 * A vertex's class keeps the fissures closed to the binding. Beside the
 * mouth's slit a vertex names its lip, and a polygon admits it only with a
 * vertex on that lip's side of the mouth (MPFB2's jaw weight under or at least
 * one half). Beside an eye a vertex names its lid, and a polygon admits it
 * unless its every lid vertex belongs to the other lid (MPFB2's
 * `orbicularis03` against `orbicularis04`). Away from the fissures a vertex
 * names no side. The region's oral cavity admits no vertex, for a skin's lining
 * follows its lips' rims.
 *
 * A vertex whose triangle no target moves stays unbound.
 *
 * @param units HM08's region.
 * @param subdivision HM08's region subdivided and laid on the face.
 * @param points The skin's positions, metres.
 * @param normals The skin's unit normals.
 * @param vertices The skin vertices to bind, ascending.
 * @param classes Per vertex to bind: bit 1 beside the mouth's slit, bit 2 then
 *   on the lower lip's side, bit 4 an upper lid, bit 8 a lower lid.
 */
export function bindHumanFaceUnits(
  units: IHumanFaceUnits,
  subdivision: IHumanFaceUnitsSubdivision,
  points: ArrayLike<number>,
  normals: ArrayLike<number>,
  vertices: Int32Array,
  classes: Uint8Array,
): IHumanFaceUnitsBinding {
  const { positions, parents, stencilStarts, stencilSources } = subdivision;
  const triangles: Int32Array = triangulateHumanFaceUnits(subdivision);

  // The subdivided vertices whose stencils reach a vertex some target moves.
  const mover: Uint8Array = new Uint8Array(units.vertexCount);
  for (const target of units.targets)
    for (let i: number = 0; i < target.indices.length; ++i)
      mover[target.indices[i]!] = 1;
  const moving: Uint8Array = new Uint8Array(subdivision.vertexCount);
  for (let v: number = 0; v < subdivision.vertexCount; ++v)
    for (let k: number = stencilStarts[v]!; k < stencilStarts[v + 1]!; ++k)
      if (mover[stencilSources[k]!] === 1) moving[v] = 1;

  // Each region polygon's admissions: bit 1 a vertex on the head's side of the
  // mouth, 2 on the jaw's, 4 an upper lid's, 8 a lower lid's, 16 one outside
  // the mouth.
  const admissions: Uint8Array = new Uint8Array(units.polygonStarts.length - 1);
  for (let f: number = 0; f < admissions.length; ++f)
    for (
      let k: number = units.polygonStarts[f]!;
      k < units.polygonStarts[f + 1]!;
      ++k
    ) {
      const v: number = units.polygons[k]!;
      const upper: number = units.upperLid[v]!;
      const lower: number = units.lowerLid[v]!;
      admissions[f]! |=
        (units.jaw[v]! >= 0.5 ? 2 : 1) |
        (upper > lower ? 4 : 0) |
        (lower > upper ? 8 : 0) |
        ((units.flags[v]! & 3) === 0 ? 16 : 0);
    }
  function admits(mask: number, kind: number): boolean {
    if ((mask & 16) === 0) return false;
    if ((kind & 1) !== 0 && (mask & ((kind & 2) !== 0 ? 2 : 1)) === 0)
      return false;
    const lids: number = mask & 12;
    return (kind & 12) === 0 || lids === 0 || (lids & kind) !== 0;
  }

  // One query per class over the triangles that admit it.
  const queries: Map<number, IAdmitted> = new Map();
  for (const kind of new Set(classes)) {
    const indices: number[] = [];
    for (let t: number = 0; t < triangles.length; t += 3)
      if (admits(admissions[parents[Math.floor(t / 6)]!]!, kind))
        indices.push(triangles[t]!, triangles[t + 1]!, triangles[t + 2]!);
    if (indices.length > 0)
      queries.set(kind, {
        indices,
        query: prepareHumanTongueLiningQuery(positions, indices, false, true),
      });
  }

  const nearest: IHumanTongueLiningQuery.INearest = {
    triangle: 0,
    point: new Float64Array(3),
  };
  const facing: IHumanTongueLiningQuery.IFacing = {
    normal: new Float64Array(3),
    cosine: 0,
  };
  const corners: Int32Array = new Int32Array(3);
  const shares: Float64Array = new Float64Array(3);
  const starts: Int32Array = new Int32Array(vertices.length + 1);
  const sources: number[] = [];
  const weights: number[] = [];
  /** Put the closest facing point into `nearest`. */
  function find(
    { query }: IAdmitted,
    x: number,
    y: number,
    z: number,
  ): boolean {
    return (
      query.queryWithin(x, y, z, Infinity, undefined, nearest, facing) <
      Infinity
    );
  }
  /** Give `nearest` a part of the vertex's row. */
  function append({ indices }: IAdmitted, part: number): void {
    for (let k: number = 0; k < 3; ++k)
      corners[k] = indices[3 * nearest.triangle + k]!;
    shareHumanTemplateTriangle(positions, corners, nearest.point, shares);
    for (let k: number = 0; k < 3; ++k) {
      sources.push(corners[k]!);
      weights.push(part * shares[k]!);
    }
  }
  for (let i: number = 0; i < vertices.length; ++i) {
    starts[i + 1] = starts[i]!;
    const found: IAdmitted | undefined = queries.get(classes[i]!);
    if (found === undefined) continue;
    const o: number = 3 * vertices[i]!;
    for (let axis: number = 0; axis < 3; ++axis)
      facing.normal[axis] = normals[o + axis]!;
    if (!find(found, points[o]!, points[o + 1]!, points[o + 2]!)) continue;
    // Beside the midline, a closest point off it ties with its reflection.
    const [x, y, z] = nearest.point;
    const tied: boolean = points[o + 2] === 0 && z !== 0;
    append(found, tied ? 0.5 : 1);
    if (tied && find(found, x!, y!, -z!)) append(found, 0.5);
    let still: boolean = true;
    for (let k: number = starts[i]!; k < sources.length; ++k)
      if (moving[sources[k]!] === 1) still = false;
    if (still) {
      sources.length = starts[i]!;
      weights.length = starts[i]!;
    }
    starts[i + 1] = sources.length;
  }
  return {
    vertices,
    starts,
    sources: Int32Array.from(sources),
    weights: Float64Array.from(weights),
  };
}

/** The triangles that admit one class. */
interface IAdmitted {
  indices: number[];
  query: IHumanTongueLiningQuery;
}

/**
 * Two triangles per subdivided quad, turning as it does. The shorter diagonal
 * parts them, so a quad and its mirror image part alike.
 */
function triangulateHumanFaceUnits({
  positions,
  quads,
}: IHumanFaceUnitsSubdivision): Int32Array {
  const triangles: Int32Array = new Int32Array((quads.length / 4) * 6);
  function diagonal(a: number, b: number): number {
    return Math.hypot(
      positions[3 * a]! - positions[3 * b]!,
      positions[3 * a + 1]! - positions[3 * b + 1]!,
      positions[3 * a + 2]! - positions[3 * b + 2]!,
    );
  }
  for (let q: number = 0; q < quads.length; q += 4) {
    const a: number = quads[q]!;
    const b: number = quads[q + 1]!;
    const c: number = quads[q + 2]!;
    const d: number = quads[q + 3]!;
    triangles.set(
      diagonal(a, c) <= diagonal(b, d) ? [a, b, c, a, c, d] : [b, c, d, b, d, a],
      (q / 4) * 6,
    );
  }
  return triangles;
}
