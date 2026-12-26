import type {
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { cross, dot, length, scale, subtract } from "../vectors/vector3";
import { atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Tangents of a mapped mesh by the method that tools bake normal maps with, one
 * XYZW row per vertex. The bitangent is `w cross(normal, tangent)`.
 *
 * Corners with equal position, normal and texture coordinate are one point.
 * Around a point, triangles that share an edge and turn the same way in the
 * texture form a group, and a group averages the directions in which the first
 * texture coordinate grows, projected to the plane of the normal and weighted by
 * the triangle's angle there. A triangle without area in the texture has no
 * direction of its own and joins a neighbour's group.
 *
 * @returns Refused where the groups at one vertex differ, since a row holds one
 *   tangent: the vertex must be split there first.
 * @reference Mikkelsen, "Simulation of Wrinkled Surfaces Revisited", ACM
 *   Transactions on Graphics 29 (2010), and the tangent space it defines, which
 *   the glTF 2.0 specification names as the default (3.7.2.1). Written from the
 *   description; no code was ported.
 */
export function modelTangents(
  { positions, normals, uvs: uv, indices }: IAutoMovieCompilerModel.ITangents,
): IAutoMovieResult<Float32Array, IAutoMovieCompilerRegistry.IRelative<"range">, null> {
  const count: number = positions.length / 3;
  if (
    !Number.isInteger(count) ||
    count < 3 ||
    normals.length !== positions.length ||
    uv.length !== count * 2
  )
    return refuse("positions", 0, "The position, normal and texture rows do not describe the same triangle mesh.");
  const corners: number = indices?.length ?? count;
  if (!corners || corners % 3)
    return refuse("indices", 0, "Specify complete triangles.");
  for (let v: number = 0; v < count; ++v) {
    const len: number = hypotBinary64(
      normals[3 * v]!,
      normals[3 * v + 1]!,
      normals[3 * v + 2]!,
    );
    // Each rounded normal component has relative error at most 2^-24.
    if (Math.abs(len - 1) > 1 / 0x100_0000)
      return refuse("normals", v * 3, "Supply a binary32 unit normal.");
  }
  for (const [i, index] of (indices ?? []).entries())
    if (!Number.isInteger(index) || index < 0 || index >= count)
      return refuse("indices", i, "A triangle references a missing vertex.");

  // Equal rows are one point, whatever index they have.
  const known: Map<string, number> = new Map();
  const point: number[] = Array.from({ length: count }, (_, v) => {
    const key: string = [
      ...positions.subarray(3 * v, 3 * v + 3), ...normals.subarray(3 * v, 3 * v + 3), ...uv.subarray(2 * v, 2 * v + 2),
    ].join();
    const first: number | undefined = known.get(key);
    if (first === undefined) known.set(key, v);
    return first ?? v;
  });
  const at = (corner: number): number => point[indices?.[corner] ?? corner]!;

  // Direction of the first texture coordinate in each triangle, and the turn of
  // its texture: 0 without area.
  const triangles: number = corners / 3;
  const along: (IAutoMovieVector3 | null)[] = [];
  const turn: number[] = [];
  const flat: boolean[] = [];
  for (let t: number = 0; t < triangles; ++t) {
    const [a, b, c]: number[] = [at(3 * t), at(3 * t + 1), at(3 * t + 2)];
    const ab: IAutoMovieVector3 = subtract(
      read(positions, b!),
      read(positions, a!),
    );
    const ac: IAutoMovieVector3 = subtract(
      read(positions, c!),
      read(positions, a!),
    );
    const v: number = uv[2 * b! + 1]! - uv[2 * a! + 1]!;
    const s: number = uv[2 * c! + 1]! - uv[2 * a! + 1]!;
    const area: number =
      (uv[2 * b!]! - uv[2 * a!]!) * s - (uv[2 * c!]! - uv[2 * a!]!) * v;
    turn.push(Math.sign(area));
    along.push(
      area === 0
        ? null
        : scale(subtract(scale(ab, s), scale(ac, v)), Math.sign(area)),
    );
    flat.push(length(cross(ab, ac)) === 0);
  }

  // Corners about one point, joined over shared edges.
  const around: Map<number, number[]> = new Map();
  for (let corner: number = 0; corner < corners; ++corner) {
    if (flat[Math.floor(corner / 3)]) continue;
    const list: number[] | undefined = around.get(at(corner));
    if (list === undefined) around.set(at(corner), [corner]);
    else list.push(corner);
  }
  const next = (corner: number): number => corner % 3 === 2
    ? corner - 2
    : corner + 1;
  const last = (corner: number): number => corner % 3 === 0
    ? corner + 2
    : corner - 1;
  const tangents: Float32Array = new Float32Array(4 * count);
  for (const [p, list] of around) {
    const edges: Map<number, number[]> = new Map();
    for (const corner of list)
      for (const end of [at(next(corner)), at(last(corner))]) {
        const shared: number[] | undefined = edges.get(end);
        if (shared === undefined) edges.set(end, [corner]);
        else shared.push(corner);
      }
    const normal: IAutoMovieVector3 = read(normals, p);
    const grouped: Set<number> = new Set();
    // Triangles with a turn found the groups. What none of them reaches has no
    // direction at all.
    for (const start of [...list].sort((a, b) =>
      Math.abs(turn[Math.floor(b / 3)]!) - Math.abs(turn[Math.floor(a / 3)]!) || a - b)) {
      if (grouped.has(start)) continue;
      const side: number = turn[Math.floor(start / 3)]!;
      const group: number[] = [start];
      grouped.add(start);
      for (const corner of group)
        for (const end of [at(next(corner)), at(last(corner))])
          for (const other of edges.get(end)!) {
            const its: number = turn[Math.floor(other / 3)]!;
            if (grouped.has(other) || (its !== 0 && its !== side)) continue;
            grouped.add(other);
            group.push(other);
          }
      let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const corner of group) {
        const direction: IAutoMovieVector3 | null = along[Math.floor(
          corner / 3,
        )]!;
        const unit: IAutoMovieVector3 | null = direction &&
          within(direction, normal);
        if (unit === null) continue;
        const from: IAutoMovieVector3 = read(positions, p);
        const one: IAutoMovieVector3 | null = within(
          subtract(read(positions, at(next(corner))), from),
          normal,
        );
        const two: IAutoMovieVector3 | null = within(
          subtract(read(positions, at(last(corner))), from),
          normal,
        );
        if (one === null || two === null) continue;
        const angle: number = atan2Binary64(
          length(cross(one, two)),
          dot(one, two),
        );
        sum =
          { x: sum.x + angle * unit.x, y: sum.y + angle * unit.y, z: sum.z + angle * unit.z };
      }
      const tangent: IAutoMovieVector3 = within(sum, normal) ?? across(normal);
      const row: number[] = [tangent.x, tangent.y, tangent.z, side === 0 ? 1 : side].map(
        Math.fround,
      );
      for (const corner of group) {
        const vertex: number = indices?.[corner] ?? corner;
        const k: number = 4 * vertex;
        if (
          tangents[k +
          3] !== 0 &&
          row.some((value, d) => value !== tangents[k + d])
        )
          return refuse("uvs", vertex * 2, "Shared frames disagree. Split the vertex at this seam.");
        tangents.set(row, k);
      }
    }
  }
  // A vertex of flat triangles only takes its twin's row, and an unused one any.
  for (let v: number = 0; v < count; ++v)
    if (tangents[4 * v + 3] === 0) {
      const twin: number = 4 * point[v]!;
      if (tangents[twin + 3] !== 0) tangents.copyWithin(4 * v, twin, twin + 4);
      else {
        const { x, y, z } = across(read(normals, v));
        tangents.set([x, y, z, 1], 4 * v);
      }
    }
  return { success: true, value: tangents };

  function refuse(field: string, i: number, reason: string): IAutoMovieResult.IFailure<
    null, IAutoMovieCompilerRegistry.IRelative<"range">
  > {
    return { success: false, value: null, errors: [
      familyFinding("model.tangents", "range", [field, i], null, reason,
        "Supply complete triangles with unit normals and separate rows where the texture is mirrored or cut."),
    ] };
  }

  function read(values: Float32Array, vertex: number): IAutoMovieVector3 {
    const i: number = 3 * vertex;
    return { x: values[i]!, y: values[i + 1]!, z: values[i + 2]! };
  }
}

/** Unit part of a vector in the plane of a normal, or null where none is left. */
function within(
  vector: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  const flat: IAutoMovieVector3 = subtract(
    vector,
    scale(normal, dot(vector, normal)),
  );
  const size: number = length(flat);
  return size > 0 ? scale(flat, 1 / size) : null;
}

/** Any unit direction in the plane of a normal. */
function across(normal: IAutoMovieVector3): IAutoMovieVector3 {
  const axis: IAutoMovieVector3 = Math.abs(normal.x) < Math.abs(normal.y)
    ? { x: 1, y: 0, z: 0 }
    : { x: 0, y: 1, z: 0 };
  return within(axis, normal)!;
}
