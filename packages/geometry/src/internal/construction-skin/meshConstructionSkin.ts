import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import { AutoMovieGeometryConstructionViews } from "../../geometry/construction/AutoMovieGeometryConstructionViews";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";

const CONSTRUCTION_VIEWS_SCALE = AutoMovieGeometryConstructionViews.SCALE;

export function meshConstructionSkin(
  body: IAutoMovieSolidBody.IBody,
): IAutoMovieConstructionRealization.IMesh {
  const vertices: number = body.mesh.positions.length / 3;
  const flat: number[] = body.mesh.positions;
  const positions: number[] = new Array<number>(flat.length);
  for (let i: number = 0; i < flat.length; ++i)
    positions[i] = flat[i]! / CONSTRUCTION_VIEWS_SCALE;
  const owners: string[] = new Array<string>(body.mesh.owners.length);
  for (let i: number = 0; i < owners.length; ++i)
    owners[i] = body.mesh.owners[i]!.name;
  return {
    positions,
    indices: body.mesh.indices.slice(),
    coordinates: body.mesh.coordinates.slice(0, 3 * vertices),
    owners,
  };
}
