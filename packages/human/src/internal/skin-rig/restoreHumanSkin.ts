import { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import type {
  IAutoMovieHumanMaterialCoordinate,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieHumanSkinInstance,
  IAutoMovieMesh,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { createHumanSkinInstance } from "./createHumanSkinInstance";
import { prepareLocateHumanSkinPoint } from "./prepareLocateHumanSkinPoint";
import { stateHumanSkinRig } from "./stateHumanSkinRig";
import { weighSkinShapes } from "./weighSkinShapes";

/**
 * Bind the readers shared by newly prepared and decoded skins.
 *
 * Instances share the material charts, strain operator and contact fields.
 * Prepare a CPU projector only on the first query for that surface.
 * Each instance then owns a workspace for the shared operator.
 *
 * The model takes its rig here, and the driven shapes the coordinates that they read, so an archive
 * stores neither.
 */
export function restoreHumanSkin(
  data: Omit<IAutoMovieHumanPreparedSkin, "coordinate" | "locate" | "instantiate">,
): IAutoMovieHumanPreparedSkin {
  const { bodyMesh, coordinates, owners }: typeof data = data;
  const bodyIndices: ArrayLike<number> | null =
    bodyMesh.indices;
  if (bodyIndices === null)
    throw new Error("A prepared Human skin needs indexed body triangles.");
  function lazyProjection(
    mesh: IAutoMovieMesh,
  ): () => AutoMovieGeometryImplicitSkinning.IMeshPlacement {
    let shared: AutoMovieGeometryImplicitSkinning.IMeshContact | undefined;
    return (): AutoMovieGeometryImplicitSkinning.IMeshPlacement => {
      shared ??= AutoMovieGeometryImplicitSkinning.prepareMeshContact(
        mesh,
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
      : lazyProjection(tongue);
  const shaped: readonly IAutoMovieMesh[] = [bodyMesh, ...data.mouthMeshes.map(({ mesh }) => mesh)];
  const rig: IAutoMovieSkinRig = stateHumanSkinRig({
    skeleton: data.skeleton,
    jointAxes: data.jointAxes,
    restFrames: data.restFrames,
    expressionJoints: data.model.expressionJoints ?? [],
    shapes: shaped.flatMap(({ targets = [] }) => targets),
  });
  // The parts of the model hold these same meshes.
  for (const mesh of shaped)
    if (mesh.targets) mesh.targets = weighSkinShapes(mesh.targets, rig);
  const prepared: IAutoMovieHumanPreparedSkin = {
    ...data,
    model: { ...data.model, rig },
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
