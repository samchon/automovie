import type { IAutoMovieMesh, IAutoMovieModelReader } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Resolve named channel targets in the drawing's own coordinates. Keep any
 * unfinished deformation intact so a rigid mesh request still reports it.
 */
export function poseFormedMesh(
  mesh: IAutoMovieMesh,
  state: IAutoMovieModelReader.IState,
  channels: ReadonlyMap<string, string>,
): IAutoMovieMesh {
  const { targets, ...base } = mesh;
  if (!targets?.length || mesh.skin || mesh.contact) return mesh;
  let positions: number[] | undefined;
  let normals: number[] | undefined;
  for (const target of targets) {
    const channel = channels.get(target.name) ?? channels.get(target.name.toLowerCase());
    if (channel === undefined || target.weight) return mesh;
    const weight = state[channel]?.[0];
    if (weight === undefined) return mesh;
    if (weight === 0) continue;
    positions ??= Array.from(mesh.positions);
    if (target.normals && mesh.normals) normals ??= Array.from(mesh.normals);
    const { indices, positions: offsets } = target;
    if (offsets.length !== (indices ? 3 * indices.length : positions.length) ||
      (target.normals && target.normals.length !== offsets.length))
      throw new RangeError(`Invalid target size on ${target.name}`);
    for (let i = 0; i < offsets.length; i += 3) {
      const j = indices ? 3 * indices[i / 3]! : i;
      if (j < 0 || j >= positions.length) throw new RangeError(`Invalid vertex on ${target.name}`);
      for (let k = 0; k < 3; ++k) {
        positions[j + k] = positions[j + k]! + weight * offsets[i + k]!;
        if (normals && target.normals)
          normals[j + k] = normals[j + k]! + weight * target.normals[i + k]!;
      }
    }
  }
  if (normals)
    for (let i = 0; i < normals.length; i += 3) {
      const length = hypotBinary64(normals[i]!, normals[i + 1]!, normals[i + 2]!);
      if (length > 0)
        for (let k = 0; k < 3; ++k) normals[i + k] = normals[i + k]! / length;
    }
  return { ...base, positions: positions ?? mesh.positions, normals: normals ?? mesh.normals };
}
