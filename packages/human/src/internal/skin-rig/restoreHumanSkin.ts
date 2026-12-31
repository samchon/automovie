import { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";
import type {
  IAutoMovieHumanMaterialCoordinate,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";
import { createHumanSkinInstance } from "./createHumanSkinInstance";
import { identifyHumanBodyRows } from "./identifyHumanBodyRows";
import { prepareLocateHumanSkinPoint } from "./prepareLocateHumanSkinPoint";

/**
 * Bind the readers shared by newly prepared and decoded skins.
 *
 * Instances share the material charts, strain operator and contact fields.
 * Prepare a CPU projector only on the first query for that surface.
 * Each instance then owns a workspace for the shared operator.
 */
export function restoreHumanSkin(
  data: Omit<IAutoMovieHumanPreparedSkin, "coordinate" | "locate" | "instantiate"> & {
    readonly surfaceNet?: IHumanSurfaceNet;
  },
): IAutoMovieHumanPreparedSkin {
  const { bodyMesh, coordinates, owners }: typeof data = data;
  const bodyIndices: ArrayLike<number> | null =
    bodyMesh.indices;
  if (bodyIndices === null)
    throw new Error("A prepared Human skin needs indexed body triangles.");
  let solver: IAutoMovieMesh | undefined;
  const solveBody = (): IAutoMovieMesh => {
    solver ??= identifyHumanBodyRows(bodyMesh);
    return solver;
  };
  function lazyProjection(
    mesh: IAutoMovieMesh,
  ): () => AutoMovieGeometryImplicitSkinning.IMeshPlacement {
    let shared: AutoMovieGeometryImplicitSkinning.IMeshContact | undefined;
    return (): AutoMovieGeometryImplicitSkinning.IMeshPlacement => {
      shared ??= AutoMovieGeometryImplicitSkinning.prepareMeshContact(
        mesh === bodyMesh ? solveBody() : mesh,
        data.restBones,
      );
      return shared.instantiatePositions();
    };
  }
  const contact: ReturnType<typeof lazyProjection> | undefined =
    bodyMesh.contact === undefined && bodyMesh.skin?.strain === undefined
      ? undefined
      : lazyProjection(bodyMesh);
  const strained: ReadonlyMap<string, ReturnType<typeof lazyProjection>> = new Map(
    data.mouthMeshes.flatMap(
      ({ name, mesh }): [string, ReturnType<typeof lazyProjection>][] =>
        mesh.skin?.strain === undefined ? [] : [[name, lazyProjection(mesh)]],
    ),
  );
  let locator: IAutoMovieHumanPreparedSkin["locate"] | undefined;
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
        : (point) => {
            locator ??= prepareLocateHumanSkinPoint({
              coordinates,
              owners,
              indices: bodyIndices,
            });
            return locator(point);
          },
    instantiate(): IAutoMovieHumanSkinInstance {
      return createHumanSkinInstance(prepared, contact, strained, solveBody);
    },
  };
  return prepared;
}
