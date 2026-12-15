import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalVertices,
} from "@automovie/interface";

import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanSelfContact } from "./IHumanSelfContact";
import type { IHumanSelfContactSurfaceQuery } from "./IHumanSelfContactSurfaceQuery";
import { prepareHumanSelfContactSurface } from "./prepareHumanSelfContactSurface";
import { readHumanSelfContactRegions } from "./readHumanSelfContactRegions";

/**
 * Prepare self-contact over a prepared Human skin: its body skin, then its eye
 * globes and its mouth parts, as one surface split into regions.
 *
 * The rest surface is read from a rest instance, where every part sits as the
 * viewer draws it. Measurement belongs to tests and captures; the render never
 * runs it.
 */
export function prepareHumanSelfContact(
  prepared: IAutoMovieHumanPreparedSkin,
): IHumanSelfContact {
  const body: IAutoMovieMesh = prepared.bodyMesh;
  if (body.skin === null || body.skin === undefined)
    throw new Error("Self-contact needs the prepared body's skin.");
  const parts: { name: string; mesh: IAutoMovieMesh }[] = [
    ...prepared.eyeMeshes,
    ...prepared.mouthMeshes,
  ].map((part) => ({ name: part.name, mesh: part.mesh }));
  const meshPositionsLength = (mesh: IAutoMovieMesh): number =>
    (readPreparedMeshBuffers(mesh)?.positions ?? mesh.positions).length;
  const bodyLength: number = meshPositionsLength(body);
  const bodyCount: number = bodyLength / 3;
  const partNames: readonly string[] = parts.map(
    (part: { name: string; mesh: IAutoMovieMesh }): string => part.name,
  );
  const partLengths: Int32Array = Int32Array.from(
    parts,
    (part: { name: string; mesh: IAutoMovieMesh }): number =>
      meshPositionsLength(part.mesh),
  );
  let vertexCount: number = bodyCount;
  for (let i: number = 0; i < partLengths.length; ++i)
    vertexCount += partLengths[i]! / 3;

  const place = (instance: IAutoMovieHumanSkinInstance): Float64Array => {
    const positions: Float64Array = new Float64Array(3 * vertexCount);
    positions.set(instance.positions(), 0);
    let at: number = bodyLength;
    for (let i: number = 0; i < partNames.length; ++i) {
      positions.set(instance.partPositions(partNames[i]!), at);
      at += partLengths[i]!;
    }
    return positions;
  };

  const rest: IAutoMovieHumanSkinInstance = prepared.instantiate();
  const positions: Float64Array = place(rest);
  rest.dispose();
  // A mesh without indices lists its triangles as consecutive vertex triples.
  const triangles = (mesh: IAutoMovieMesh): ArrayLike<number> =>
    readPreparedMeshBuffers(mesh)?.indices ??
    mesh.indices ??
    Int32Array.from(
      { length: meshPositionsLength(mesh) / 3 },
      (_, v: number): number => v,
    );
  const pieces: ArrayLike<number>[] = [
    body,
    ...parts.map((part) => part.mesh),
  ].map(triangles);
  const indices: Int32Array = new Int32Array(
    pieces.reduce(
      (sum: number, piece: ArrayLike<number>): number => sum + piece.length,
      0,
    ),
  );
  let triangleAt: number = 0;
  let vertexAt: number = 0;
  pieces.forEach((piece: ArrayLike<number>, at: number): void => {
    for (let k: number = 0; k < piece.length; ++k)
      indices[triangleAt++] = piece[k]! + vertexAt;
    vertexAt += meshPositionsLength(at === 0 ? body : parts[at - 1]!.mesh) / 3;
  });
  // The parts weld by position alone; a body vertex keeps its seam source.
  const physicalVertices: IAutoMovieMeshPhysicalVertices | undefined =
    body.physicalVertices === undefined
      ? undefined
      : {
          sources: body.physicalVertices.sources,
          vertices: [
            ...body.physicalVertices.vertices,
            ...new Array<null>(vertexCount - bodyCount).fill(null),
          ],
        };
  const { regions, vertexRegions } = readHumanSelfContactRegions({
    skin: body.skin,
    helpers: prepared.skeleton.helpers,
    owners: prepared.owners,
    coordinates: prepared.coordinates,
    lining: HUMAN_MOUTH_LINING_OWNERS,
    parts: parts.map((part) => ({
      name: part.name,
      vertexCount: meshPositionsLength(part.mesh) / 3,
    })),
  });
  const surface: IHumanSelfContactSurfaceQuery = prepareHumanSelfContactSurface(
    {
      positions,
      indices,
      ...(physicalVertices === undefined ? {} : { physicalVertices }),
      regions,
      vertexRegions,
    },
  );
  return {
    ...surface,
    parts: parts.map((part): string => part.name),
    place,
  };
}
