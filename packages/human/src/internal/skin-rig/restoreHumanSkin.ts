import { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import type {
  IAutoMovieHumanMaterialCoordinate,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieHumanSkinInstance,
  IAutoMovieMesh,
} from "@automovie/interface";

import { readPreparedMeshBuffers } from "./archive/readPreparedMeshBuffers";
import { viewPreparedMesh } from "./archive/viewPreparedMesh";
import { createHumanSkinInstance } from "./createHumanSkinInstance";
import { prepareLocateHumanSkinPoint } from "./prepareLocateHumanSkinPoint";

/**
 * Bind the readers shared by newly prepared and decoded skins.
 *
 * Instances share the material charts, strain operator and contact fields.
 * Prepare a CPU projector only on the first query for that surface, reusing
 * any prebuilt tongue strain operator handed off from cold consonant baking.
 * Each instance then owns a workspace for the shared operator.
 */
export function restoreHumanSkin(
  data: Omit<IAutoMovieHumanPreparedSkin, "coordinate" | "locate" | "instantiate">,
  tongueStrain?: AutoMovieGeometryImplicitSkinning.IMeshContact,
): IAutoMovieHumanPreparedSkin {
  const { bodyMesh, coordinates, owners }: typeof data = data;
  const bodyIndices: ArrayLike<number> | null =
    readPreparedMeshBuffers(bodyMesh)?.indices ?? bodyMesh.indices;
  if (bodyIndices === null)
    throw new Error("A prepared Human skin needs indexed body triangles.");
  function lazyProjection(
    mesh: IAutoMovieMesh,
    prebuilt?: AutoMovieGeometryImplicitSkinning.IMeshContact,
  ): () => AutoMovieGeometryImplicitSkinning.IMeshPlacement {
    let shared: AutoMovieGeometryImplicitSkinning.IMeshContact | undefined =
      prebuilt;
    return (): AutoMovieGeometryImplicitSkinning.IMeshPlacement => {
      shared ??= AutoMovieGeometryImplicitSkinning.prepareMeshContact(
        viewPreparedMesh(mesh),
        data.restBones,
        data.skeleton.helpers,
      );
      return shared.instantiatePositions();
    };
  }
  const contact: ReturnType<typeof lazyProjection> | undefined =
    bodyMesh.contact === undefined && bodyMesh.skin?.strain === undefined
      ? undefined
      : lazyProjection(bodyMesh);
  const tongue: IAutoMovieMesh | undefined = data.mouthMeshes.find(
    (part: IAutoMovieHumanPreparedSkinMouthPart): boolean => part.name === "mouth.tongue",
  )?.mesh;
  const strain: ReturnType<typeof lazyProjection> | undefined =
    tongue?.skin?.strain === undefined
      ? undefined
      : lazyProjection(tongue, tongueStrain);
  const prepared: IAutoMovieHumanPreparedSkin = {
    ...data,
    coordinate(vertex: number): IAutoMovieHumanMaterialCoordinate {
      if (coordinates.length === 0)
        throw new Error("Prepared skin archive omitted material coordinates.");
      return {
        owner: owners[coordinates[3 * vertex]!]!,
        station: coordinates[3 * vertex + 1]!,
        phase: coordinates[3 * vertex + 2]!,
      };
    },
    locate:
      coordinates.length === 0
        ? (): never => {
            throw new Error(
              "Prepared skin archive omitted material coordinates.",
            );
          }
        : prepareLocateHumanSkinPoint({
            coordinates,
            owners,
            indices: bodyIndices,
          }),
    instantiate(): IAutoMovieHumanSkinInstance {
      return createHumanSkinInstance(prepared, contact, strain);
    },
  };
  return prepared;
}
