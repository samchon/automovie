import type {
  IAutoMovieConstructionRealization,
  IAutoMovieSolidBody,
  IAutoMovieSolidMesh,
} from "@automovie/interface";

import { CONSTRUCTION_VIEWS_SCALE } from "../solid-construction/CONSTRUCTION_VIEWS_SCALE";

export function meshConstructionSkin(
  body: IAutoMovieSolidBody.IBody,
): IAutoMovieConstructionRealization.IMesh {
  const vertices: number = body.mesh.positions.length / 3;
  return {
    positions: body.mesh.positions.map(
      (x: number): number => x / CONSTRUCTION_VIEWS_SCALE,
    ),
    indices: body.mesh.indices.slice(),
    coordinates: body.mesh.coordinates.slice(0, 3 * vertices),
    owners: body.mesh.owners.map(
      (o: IAutoMovieSolidMesh.IOwner): string => o.name,
    ),
  };
}
