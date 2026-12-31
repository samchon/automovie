import type { IAutoMovieCompilerModelProvider, IAutoMovieModelPart } from "@automovie/interface";

import type { IHumanSurface } from "../../internal/profile-loft/IHumanSurface";
import { ownHumanShapeFace } from "./ownHumanShapeFace";

/** One object per part, which holds the faces whose symmetric majority owner is that part. */
export function buildHumanShapeModel(
  id: string,
  { positions, normals, indices, owners, parts }: Omit<IHumanSurface, "normals"> & { readonly normals: ArrayLike<number> },
): IAutoMovieCompilerModelProvider.IAssembly {
  // Append in source order. The output indices double as the source vertex
  // list until that part is numbered, so only one remapping is live at once.
  const faces: number[][] = parts.map(() => []);
  for (let t = 0; t < indices.length; t += 3) {
    const owner = ownHumanShapeFace(owners, indices, parts, t);
    faces[owner]!.push(indices[t]!, indices[t + 1]!, indices[t + 2]!);
  }
  const drawn: IAutoMovieModelPart[] = [];
  for (const [owner, own] of faces.entries()) {
    if (!own.length) continue;
    const places = new Map<number, number>();
    const points: number[] = [];
    const directions: number[] = [];
    for (let i = 0; i < own.length; ++i) {
      const vertex = own[i]!;
      let local = places.get(vertex);
      if (local === undefined) {
        local = places.size;
        places.set(vertex, local);
        const p = 3 * vertex;
        points.push(positions[p]!, positions[p + 1]!, positions[p + 2]!);
        directions.push(normals[p]!, normals[p + 1]!, normals[p + 2]!);
      }
      own[i] = local;
    }
    drawn.push({
      id: parts[owner]!, name: null, material: "clay", attachedBone: null, transform: null,
      geometry: {
        type: "mesh",
        mesh: {
          positions: points, normals: directions, uvs: null, indices: own, skin: null,
          // An owner split duplicates points for presentation. Keep the
          // original rows, including both sides of a closed fissure.
          physicalVertices: {
            sources: [{ domain: id, id: 0, count: positions.length / 3 }],
            vertices: Array.from(places.keys()),
          },
        },
      },
    });
  }
  return {
    id, name: null, body: null, parts: drawn,
    materials: [{
      id: "clay", name: null, baseColor: { r: 0.62, g: 0.58, b: 0.55, a: 1, hex: null },
      opacity: 1, metallic: 0, roughness: 0.8, emissive: null, baseColorTexture: null,
    }],
  };
}
