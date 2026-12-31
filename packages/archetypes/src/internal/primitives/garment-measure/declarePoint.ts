import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/** State one flat-chart point in metres. */
export function declarePoint(x: IAutoMovieGarmentDeclaration.Coordinate, y: IAutoMovieGarmentDeclaration.Coordinate): IAutoMovieGarmentDeclaration.IPoint {
  return { x, y };
}
