import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelOutputScale,
} from "@automovie/interface";

import { deriveAreaWeightedNormals32 } from "../primitive-meshing/deriveAreaWeightedNormals32";
import { skinScaleTarget } from "./skinScaleTarget";

/** Apply just this part's scale outputs, already grouped in declaration order. */
export function withScaleTargets(
  id: string,
  mesh: IAutoMovieMesh,
  axes: ReadonlySet<Axis>,
): IAutoMovieMesh {
  const positions: Float32Array = Float32Array.from(mesh.positions);
  const normals: ArrayLike<number> = mesh.normals ??
    deriveAreaWeightedNormals32(positions, mesh.indices);
  const made: readonly IAutoMovieMeshMorphTarget[] = [...axes].map(
    (axis): IAutoMovieMeshMorphTarget => ({
      name: skinScaleTarget({ part: id, axis }),
      positions: along(positions, axis, 1),
      normals: along(normals, axis, -1),
    }),
  );
  return { ...mesh, targets: [...(mesh.targets ?? []), ...made] };
}

type Axis = IAutoMovieModelOutputScale["axis"];

/** The part of each vector that lies along an axis, times a sign. */
function along(
  vectors: ArrayLike<number>,
  axis: Axis,
  sign: number,
): Float32Array {
  const offset: number = { x: 0, y: 1, z: 2 }[axis];
  const out: Float32Array = new Float32Array(vectors.length);
  for (let at: number = offset; at < out.length; at += 3)
    out[at] = sign * vectors[at]!;
  return out;
}
