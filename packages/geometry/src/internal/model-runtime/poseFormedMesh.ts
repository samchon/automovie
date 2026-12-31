import type { IAutoMovieMesh, IAutoMovieMeshMorphTarget, IAutoMovieModelReader } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Resolve named channel targets in the drawing's own coordinates. Keep any
 * unfinished deformation intact so a rigid mesh request still reports it.
 */
export function poseFormedMesh(channels: ReadonlySet<string>) {
  const folded = new Map<string, string | null>();
  for (const id of channels) {
    const key = id.toLowerCase();
    folded.set(key, folded.has(key) ? null : id);
  }
  const plans = new Map<IAutoMovieMesh, Map<string, Binding[]> | null>();
  function bind(mesh: IAutoMovieMesh): Map<string, Binding[]> | null {
    if (!mesh.targets?.length || mesh.skin || mesh.contact) return null;
    const groups = new Map<string, Binding[]>();
    for (const [index, target] of mesh.targets.entries()) {
      const name = target.name;
      const id = channels.has(name) ? name : folded.get(name.toLowerCase());
      if (id === undefined || id === null || target.weight) return null;
      let group = groups.get(id);
      if (!group) groups.set(id, (group = []));
      group.push({ index, target, id });
    }
    return groups;
  }
  return (state: IAutoMovieModelReader.IState) => {
    let active: string[] | undefined;
    return (mesh: IAutoMovieMesh): IAutoMovieMesh => {
      let plan = plans.get(mesh);
      if (plan === undefined) plans.set(mesh, (plan = bind(mesh)));
      if (!plan) return mesh;
      active ??= [...channels].filter((id) => state[id]?.[0] !== 0);
      const targets: Binding[] = [];
      for (const id of active) {
        const group = plan.get(id);
        if (!group) continue;
        if (state[id]?.[0] === undefined) return mesh;
        for (const binding of group) targets.push(binding);
      }
      // Preserve the declared addition order even across interleaved names.
      return apply(mesh, state, targets.sort((a, b) => a.index - b.index));
    };
  };
}

type Binding = { index: number; target: IAutoMovieMeshMorphTarget; id: string };

function apply(
  mesh: IAutoMovieMesh,
  state: IAutoMovieModelReader.IState,
  active: readonly Binding[],
): IAutoMovieMesh {
  const { targets: _targets, ...base } = mesh;
  let positions: number[] | undefined;
  let normals: number[] | undefined;
  for (const { target, id } of active) {
    const weight = state[id]![0]!;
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
