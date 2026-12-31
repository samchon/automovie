import type { IAutoMovieMesh, IAutoMovieMeshSkin } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import type { IPreparedSkinStrain } from "./IPreparedSkinStrain";
import type { ISkinMiss } from "./ISkinMiss";
import { prepareSkinNormalSupport } from "./prepareSkinNormalSupport";
import { prepareSkinPoisson } from "./prepareSkinPoisson";
import { prepareStretchLimit } from "./prepareStretchLimit";
import { resolveSkinRepresentatives } from "./resolveSkinRepresentatives";
import { transportSkinFrame } from "./transportSkinFrame";

/**
 * Fit the posed surface to the local skin derivatives, then limit principal
 * stretch. Geometry and the sparse operator are shared. Each instance owns its
 * solve.
 *
 * References: O. Sorkine and M. Alexa, "As-Rigid-As-Possible Surface
 * Modeling", 2007, sections 2 and 3. The local rotations are replaced by the skin's own
 * Jacobians, and an area term over the squared radius holds the result near
 * the driven surface. That term also bounds how far an unfinished solve can leave
 * a vertex, so the solve ends within the deviation of a drawn surface.
 *
 * Offsets that a pose adds to the rest shape belong to the shape the surface is
 * fitted to, so the fit does not take them back. The stretch is still limited
 * against the rest shape itself.
 */
export function prepareSkinStrain(
  mesh: IAutoMovieMesh,
): IPreparedSkinStrain {
  const vertex: Int32Array = resolveSkinRepresentatives(mesh);
  const skin: IAutoMovieMeshSkin = mesh.skin!;
  const strain: IAutoMovieMeshSkin.IStrain = skin.strain!;
  const rest: ArrayLike<number> = mesh.positions;
  const count: number = rest.length / 3;
  const stride: number = skin.influences ?? 4;
  const radius: Float64Array = new Float64Array(count);
  const squares: number[] = Array.from(
    strain.radii,
    (r: number): number => r * r,
  );
  for (let i: number = 0; i < count; ++i) {
    let joint: number = -1;
    let mixed: boolean = false;
    let square: number = 0;
    let total: number = 0;
    for (let k: number = stride * i; k < stride * i + stride; ++k) {
      const weight: number = skin.weights[k]!;
      if (weight === 0) continue;
      const index: number = skin.boneIndices[k]!;
      total += weight;
      if (joint >= 0 && index !== joint) mixed = true;
      joint = index;
      square += weight * squares[index]!;
    }
    const u: number = vertex[i]!;
    if (!mixed || i === u) radius[u] = mixed ? square / total : 0;
  }
  const faces: Int32Array =
    mesh.indices === null
      ? vertex
      : Int32Array.from(mesh.indices, (i: number): number => vertex[i]!);
  const start: Int32Array = new Int32Array(count + 1);
  for (const i of faces) if (radius[i]! > 0) start[i + 1] = start[i + 1]! + 1;
  for (let i: number = 0; i < count; ++i)
    start[i + 1] = start[i + 1]! + start[i]!;
  const neighbor: Int32Array = new Int32Array(2 * start[count]!);
  const weight: Float64Array = new Float64Array(neighbor.length);
  const degree: Int32Array = new Int32Array(count);
  const diagonal: Float64Array = new Float64Array(count);
  const inverse: Float64Array = new Float64Array(faces.length);
  const tangent: Float64Array | undefined =
    1 / strain.maximum > 0 ? new Float64Array(2 * faces.length) : undefined;
  const areas: Float64Array = new Float64Array(faces.length / 3);
  for (let t: number = 0; t < faces.length; t += 3) {
    const a: number = faces[t]!;
    const b: number = faces[t + 1]!;
    const c: number = faces[t + 2]!;
    if (!radius[a] && !radius[b] && !radius[c]) continue;
    const x: number = rest[3 * b]! - rest[3 * a]!;
    const y: number = rest[3 * b + 1]! - rest[3 * a + 1]!;
    const z: number = rest[3 * b + 2]! - rest[3 * a + 2]!;
    const u: number = rest[3 * c]! - rest[3 * a]!;
    const v: number = rest[3 * c + 1]! - rest[3 * a + 1]!;
    const w: number = rest[3 * c + 2]! - rest[3 * a + 2]!;
    const area: number = hypotBinary64(
      y * w - z * v,
      z * u - x * w,
      x * v - y * u,
    );
    if (area === 0) continue;
    const triangleArea: number = 0.5 * area;
    areas[t / 3] = triangleArea;
    const lump: number = triangleArea / 3;
    const inverseArea: number = 1 / area;
    const factor: number = 0.5 * inverseArea;
    const ab: number = x * x + y * y + z * z;
    const ac: number = u * u + v * v + w * w;
    const dot: number = x * u + y * v + z * w;
    const length: number = Math.sqrt(ab);
    inverse[t] = 1 / length;
    inverse[t + 1] = -dot * inverse[t]! * inverseArea;
    inverse[t + 2] = length * inverseArea;
    if (tangent) {
      const h: number = inverse[t]!;
      const q: number = inverse[t + 1]!;
      const r: number = inverse[t + 2]!;
      tangent[2 * t] = h * x;
      tangent[2 * t + 1] = h * y;
      tangent[2 * t + 2] = h * z;
      tangent[2 * t + 3] = q * x + r * u;
      tangent[2 * t + 4] = q * y + r * v;
      tangent[2 * t + 5] = q * z + r * w;
    }
    corner(a, b, c, dot);
    corner(b, c, a, ab - dot);
    corner(c, a, b, ac - dot);

    function corner(i: number, j: number, k: number, product: number): void {
      if (radius[i]) {
        diagonal[i] = diagonal[i]! + lump / radius[i]!;
      }
      if (!radius[j] && !radius[k]) return;
      const halfCotangent: number = product * factor;
      add(j, k, halfCotangent);
      add(k, j, halfCotangent);
    }
  }
  // The edges are added to the diagonal next, so the screen keeps its own copy.
  const screen: Float64Array = diagonal.slice();
  const rows: number[] = [];
  let edges: number = 0;
  const slots: Int32Array = new Int32Array(count).fill(-1);
  const selected: number[] = [];
  for (let i: number = 0; i < count; ++i) {
    if (!diagonal[i]) continue;
    rows.push(i);
    select(i);
    for (let k: number = 2 * start[i]!; k < 2 * start[i]! + degree[i]!; ++k) {
      select(neighbor[k]!);
      if (neighbor[k]! > i || !radius[neighbor[k]!]) ++edges;
      diagonal[i] = diagonal[i]! + weight[k]!;
    }
  }
  const active: Int32Array = Int32Array.from(rows);
  const vertices: Int32Array = Int32Array.from(selected);
  const mate: Int32Array = new Int32Array(count);
  const cross: Float64Array = new Float64Array(count);
  const step: Float64Array = new Float64Array(count);
  const prepare: ReturnType<typeof prepareSkinPoisson> = prepareSkinPoisson(
    active,
    start,
    degree,
    neighbor,
    weight,
    diagonal,
    screen,
    DRAWN_DEVIATION,
    (i: number, j: number, ii: number, ij: number, jj: number): void => {
      step[i] = ii;
      mate[i] = j;
      if (i === j) return;
      step[j] = jj;
      cross[i] = ij;
      cross[j] = ij;
      mate[j] = i;
    },
  );
  const activeFaceList: number[] = [];
  for (let f: number = 0; f < areas.length; ++f)
    if (areas[f]) activeFaceList.push(f);
  const activeFaces: Int32Array = Int32Array.from(activeFaceList);
  const prepareLimit: ReturnType<typeof prepareStretchLimit> | undefined =
    tangent && prepareStretchLimit(
      faces,
      inverse,
      areas,
      active,
      step,
      mate,
      cross,
      strain.maximum,
    );
  type Limit = ReturnType<ReturnType<typeof prepareStretchLimit>>;
  const pairs: Int32Array = new Int32Array(2 * edges);
  const geometry: Float64Array = new Float64Array(4 * edges);
  let at: number = 0;
  for (const i of active) {
    const stop: number = 2 * start[i]! + degree[i]!;
    for (let k: number = 2 * start[i]!; k < stop; ++k) {
      const j: number = neighbor[k]!;
      if (j < i && radius[j]) continue;
      pairs[2 * at] = i;
      pairs[2 * at + 1] = j;
      geometry[4 * at] = rest[3 * i]! - rest[3 * j]!;
      geometry[4 * at + 1] = rest[3 * i + 1]! - rest[3 * j + 1]!;
      geometry[4 * at + 2] = rest[3 * i + 2]! - rest[3 * j + 2]!;
      geometry[4 * at + 3] = weight[k]!;
      ++at;
    }
  }
  // Only a free physical point and its attribute copies can receive a
  // displacement. In the absence of copies, reuse the ordered solve rows.
  const duplicates: number[] = [];
  for (let i: number = 0; i < count; ++i)
    if (vertex[i] !== i && screen[vertex[i]!]) duplicates.push(i);
  const copies: Int32Array = Int32Array.from(duplicates);
  const shifted: Int32Array = copies.length
    ? new Int32Array(active.length + copies.length)
    : active;
  if (copies.length) {
    let cursor: number = 0;
    for (let i: number = 0; i < count; ++i)
      if (screen[vertex[i]!]) shifted[cursor++] = i;
  }
  let support: IPreparedSkinStrain["normals"] | undefined;
  return {
    vertex, faces, shifted, copies, instantiate,
    normals() {
      support ??= prepareSkinNormalSupport(vertex, faces, slots);
      return support();
    },
  };

  function select(i: number): void {
    if (slots[i] === -1) slots[i] = 9 * (selected.push(i) - 1);
  }

  function add(i: number, j: number, value: number): void {
    if (!radius[i]) return;
    let k: number = 2 * start[i]!;
    const stop: number = k + degree[i]!;
    while (k < stop && neighbor[k] !== j) ++k;
    if (k === stop) {
      neighbor[k] = j;
      degree[i] = degree[i]! + 1;
    }
    weight[k] = weight[k]! + value;
  }

  function instantiate(): ReturnType<IPreparedSkinStrain["instantiate"]> {
    const jacobian: Float64Array = new Float64Array(9 * vertices.length);
    const rhs: Float64Array = new Float64Array(rest.length);
    const shift: Float64Array = new Float64Array(rest.length);
    const solve: ReturnType<typeof prepare> = prepare();
    const limit: Limit | undefined = prepareLimit?.();
    const frames: Float64Array | undefined =
      tangent && new Float64Array(3 * faces.length);
    return (
      positions: Float64Array,
      read: (
        vertices: Int32Array,
        out: Float64Array,
        slots: Int32Array,
      ) => void,
      offsets?: Float64Array,
    ): ISkinMiss | undefined => {
      read(vertices, jacobian, slots);
      if (vertices.length === count) {
        shift.fill(0);
        rhs.fill(0);
      } else {
        for (const i of active) shift.fill(0, 3 * i, 3 * i + 3);
        for (const i of vertices) rhs.fill(0, 3 * i, 3 * i + 3);
      }
      for (let k: number = 0; k < edges; ++k) {
        const i: number = pairs[2 * k]!;
        const j: number = pairs[2 * k + 1]!;
        const a: number = 3 * i;
        const b: number = 3 * j;
        let x: number = geometry[4 * k]!;
        let y: number = geometry[4 * k + 1]!;
        let z: number = geometry[4 * k + 2]!;
        if (offsets !== undefined) {
          x += offsets[a]! - offsets[b]!;
          y += offsets[a + 1]! - offsets[b + 1]!;
          z += offsets[a + 2]! - offsets[b + 2]!;
        }
        for (let d: number = 0; d < 3; ++d) {
          const u: number = slots[i]! + 3 * d;
          const v: number = slots[j]! + 3 * d;
          const target: number =
            0.5 *
            ((jacobian[u]! + jacobian[v]!) * x +
              (jacobian[u + 1]! + jacobian[v + 1]!) * y +
              (jacobian[u + 2]! + jacobian[v + 2]!) * z);
          const residual: number =
            target - (positions[a + d]! - positions[b + d]!);
          if (
            Math.abs(residual) >
            64 *
              Number.EPSILON *
              Math.max(
                1,
                Math.abs(positions[a + d]!),
                Math.abs(positions[b + d]!),
              )
          ) {
            const value: number = geometry[4 * k + 3]! * residual;
            rhs[a + d] = rhs[a + d]! + value;
            rhs[b + d] = rhs[b + d]! - value;
          }
        }
      }
      const load: number = solve(rhs, shift);
      let bounds: Pick<ISkinMiss, "stretched" | "leaned"> = {
        stretched: false,
        leaned: false,
      };
      if (limit && frames && tangent) {
        for (let af: number = 0; af < activeFaces.length; ++af) {
          const f: number = activeFaces[af]!;
          const t: number = 3 * f;
          transportSkinFrame(
            frames,
            f,
            tangent,
            jacobian,
            slots[faces[t]!]!,
            slots[faces[t + 1]!]!,
            slots[faces[t + 2]!]!,
          );
        }
        bounds = limit(positions, shift, rhs, frames);
      }
      for (const i of shifted)
        for (let d: number = 0; d < 3; ++d)
          positions[3 * i + d] =
            positions[3 * i + d]! + shift[3 * vertex[i]! + d]!;
      return load > 0 || bounds.stretched || bounds.leaned
        ? { load, ...bounds, flat: 0 }
        : undefined;
    };
  }
}
