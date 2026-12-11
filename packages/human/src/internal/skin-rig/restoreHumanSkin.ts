import { AutoMovieEngineImplicitSkinning } from "@automovie/engine";
import type {
  IAutoMovieHumanMaterialCoordinate,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
} from "@automovie/interface";

import { createHumanSkinInstance } from "./createHumanSkinInstance";
import { prepareLocateHumanSkinPoint } from "./prepareLocateHumanSkinPoint";

/**
 * Bind the readers shared by newly prepared and decoded skins.
 *
 * The indexed body supplies the material charts and the rest contact fields.
 * Instances share those tables and each owns its posed contact workspace.
 */
export function restoreHumanSkin(
  data: Omit<IAutoMovieHumanPreparedSkin, "coordinate" | "locate" | "instantiate">,
): IAutoMovieHumanPreparedSkin {
  const { bodyMesh, coordinates, owners } = data;
  if (bodyMesh.indices === null)
    throw new Error("A prepared Human skin needs indexed body triangles.");
  const contact: AutoMovieEngineImplicitSkinning.IMeshContact | undefined =
    bodyMesh.contact === undefined
      ? undefined
      : AutoMovieEngineImplicitSkinning.prepareMeshContact(
          bodyMesh,
          data.restBones,
          data.skeleton.helpers ?? [],
          data.jointAxes,
        );
  const prepared: IAutoMovieHumanPreparedSkin = {
    ...data,
    coordinate(vertex: number): IAutoMovieHumanMaterialCoordinate {
      return {
        owner: owners[coordinates[3 * vertex]!]!,
        station: coordinates[3 * vertex + 1]!,
        phase: coordinates[3 * vertex + 2]!,
      };
    },
    locate: prepareLocateHumanSkinPoint({
      coordinates,
      owners,
      indices: bodyMesh.indices,
    }),
    instantiate(): IAutoMovieHumanSkinInstance {
      return createHumanSkinInstance(prepared, contact?.instantiate());
    },
  };
  return prepared;
}
