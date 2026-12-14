import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanModeAStationDomain } from "./IHumanModeAStationDomain";
import type { IHumanParametricShapeInput } from "./IHumanParametricShapeInput";

/**
 * Build a `prepareHumanParametricShape` master descriptor directly from an
 * `IAutoMovieHumanPreparedSkin` without triggering `#5148` lazy-boxing array
 * getters on `skin.bodyMesh` (#5154).
 *
 * Reads the private `PREPARED_MESH_BUFFERS` typed arrays when attached (e.g.
 * restored v51 archive skins) and falls back to `bodyMesh.positions`,
 * `bodyMesh.normals`, and `bodyMesh.indices` for plain in-memory meshes.
 *
 * @param skin Immutable prepared realistic human skin.
 * @param stationDomains Optional observed millimetre station domains by owner name.
 */
export function masterFromPreparedHumanSkin(
  skin: IAutoMovieHumanPreparedSkin,
  stationDomains?:
    | ReadonlyMap<string, IHumanModeAStationDomain>
    | Readonly<Record<string, IHumanModeAStationDomain>>,
): IHumanParametricShapeInput["master"] {
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
    skin.bodyMesh,
  );
  const positions: ArrayLike<number> =
    buffers?.positions ?? skin.bodyMesh.positions;
  const normals: ArrayLike<number> | null =
    buffers?.normals ?? skin.bodyMesh.normals;
  const indices: ArrayLike<number> | null =
    buffers?.indices ?? skin.bodyMesh.indices;
  if (normals === null)
    throw new Error("prepared human skin bodyMesh is missing normals");
  if (indices === null)
    throw new Error("prepared human skin bodyMesh is missing indices");
  return {
    positions,
    normals,
    indices,
    coordinates: skin.coordinates,
    owners: skin.owners,
    ...(skin.bodyMesh.targets === undefined
      ? {}
      : { targets: skin.bodyMesh.targets }),
    ...(stationDomains === undefined ? {} : { stationDomains }),
  };
}
