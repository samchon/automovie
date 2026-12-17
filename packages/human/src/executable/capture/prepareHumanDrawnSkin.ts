import type { IAutoMovieHumanPreparedSkin, IAutoMovieMesh } from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import { readPreparedMeshBuffers } from "../../internal/skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanDrawnSkin } from "./IHumanDrawnSkin";
import type { prepareHumanDrawSource } from "./prepareHumanDrawSource";

/**
 * Read the drawn body at the vertices of its prepared skin.
 *
 * Drawn positions include skinning, contact and every morph the renderer
 * applies, through `getVertexPosition` on the piece that draws each vertex.
 * Contact may give a piece its own copy of the same vertices, which this keeps
 * reading.
 *
 * @param skin The prepared skin the instance draws.
 * @param instance The live instance, at its prepared rest shape.
 * @param readSource Reader of each piece's prepared vertices.
 * @param name What is mounted on the skin, for messages.
 * @throws {Error} For a disposed or reshaped instance, a body that is not
 *   skinned, or drawn pieces that do not match the prepared skin.
 */
export function prepareHumanDrawnSkin(
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "revision">,
  instance: IAutoMovieRenderModelInstance,
  readSource: ReturnType<typeof prepareHumanDrawSource>,
  name: "brow" | "lash",
): IHumanDrawnSkin {
  if (instance.disposed)
    throw new Error("The render instance has been disposed.");
  if (instance.shapeRevision !== 0)
    throw new Error(`A ${name} mount needs the instance's prepared rest shape.`);
  const body: THREE.Object3D | undefined = instance.model.parts.get("body");
  if (!(body instanceof THREE.SkinnedMesh))
    throw new Error(`A ${name} mount needs a skinned body part.`);
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  const revision: string = skin.revision;
  const count: number =
    (readPreparedMeshBuffers(bodyMesh)?.positions ?? bodyMesh.positions).length / 3;
  // Morph regions keep the body's identity local transform, so every piece reads in one frame.
  const pieces: THREE.SkinnedMesh[] = [body, ...body.children].filter(
    (part: THREE.Object3D): part is THREE.SkinnedMesh => part instanceof THREE.SkinnedMesh &&
      (part === body || part.userData.automovieMorphRegion === true),
  );
  // Each piece's vertex mapping and count, which a contact copy shares.
  const sources: unknown[] = pieces.map(
    (piece: THREE.SkinnedMesh): unknown => readSource(piece.geometry),
  );
  const counts: number[] = pieces.map(
    (piece: THREE.SkinnedMesh): number => piece.geometry.getAttribute("position").count,
  );
  const pieceOf: Int32Array = new Int32Array(count).fill(-1);
  const localOf: Int32Array = new Int32Array(count);
  sources.forEach((source: unknown, index: number): void => {
    if (source !== undefined && !(source instanceof Int32Array))
      throw new Error("The drawn body has an invalid vertex mapping.");
    const drawn: number = counts[index]!;
    if (drawn !== (source?.length ?? count))
      throw new Error("The drawn body does not match the prepared skin.");
    for (let i: number = 0; i < drawn; ++i) {
      const row: number = source === undefined ? i : source[i]!;
      if (!(row >= 0 && row < count))
        throw new Error("The drawn body does not match the prepared skin.");
      pieceOf[row] = index;
      localOf[row] = i;
    }
  });
  const positions: Float64Array = new Float64Array(3 * count);
  const point: THREE.Vector3 = new THREE.Vector3();
  return {
    positions,
    check(): void {
      if (instance.disposed)
        throw new Error("The render instance has been disposed.");
      if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
        throw new Error(`Stale ${name} skin generation`);
      if (instance.shapeRevision !== 0)
        throw new Error("The instance's rest shape changed after mounting.");
      if (pieces.some((piece: THREE.SkinnedMesh, index: number): boolean =>
        readSource(piece.geometry) !== sources[index] ||
        piece.geometry.getAttribute("position").count !== counts[index]))
        throw new Error("The drawn body no longer matches the prepared skin.");
    },
    read(vertices: ArrayLike<number>): void {
      for (let i: number = 0; i < vertices.length; ++i) {
        const vertex: number = vertices[i]!;
        const piece: THREE.SkinnedMesh | undefined = pieces[pieceOf[vertex]!];
        if (piece === undefined) throw new Error(`A ${name} root has no drawn skin.`);
        piece.getVertexPosition(localOf[vertex]!, point);
        point.toArray(positions, 3 * vertex);
      }
    },
  };
}
