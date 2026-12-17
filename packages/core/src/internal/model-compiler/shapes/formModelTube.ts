import type {
  IAutoMovieModelShapeTube,
  IAutoMovieProfilePoint,
} from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";
import { formModelRound } from "./formModelRound";

/** The wall between every two neighbouring stations, divided into sectors. */
export function formModelTube(shape: IAutoMovieModelShapeTube): IModelSolid[] {
  const sections: IAutoMovieProfilePoint[][] = [];
  for (let k: number = 0; k + 1 < shape.stations.length; ++k) {
    const low: IAutoMovieModelShapeTube.IStation = shape.stations[k]!;
    const high: IAutoMovieModelShapeTube.IStation = shape.stations[k + 1]!;
    for (const { y, outer, inner } of [low, high])
      if ((inner ?? 0) > outer)
        throw new Error(
          `its inner radius of ${inner} exceeds the outer one of ${outer} at ${y}`,
        );
    sections.push([
      { x: low.inner ?? 0, y: low.y },
      { x: low.outer, y: low.y },
      { x: high.outer, y: high.y },
      { x: high.inner ?? 0, y: high.y },
    ]);
  }
  return formModelRound(
    shape,
    sections.map((section: IAutoMovieProfilePoint[]): IAutoMovieProfilePoint[] =>
      // A wall that thins to one circle has one corner there.
      section.filter(
        (point: IAutoMovieProfilePoint, i: number): boolean =>
          !section
            .slice(0, i)
            .some(
              (other: IAutoMovieProfilePoint): boolean =>
                other.x === point.x && other.y === point.y,
            ),
      ),
    ),
    shape.stations.every(
      (station: IAutoMovieModelShapeTube.IStation): boolean =>
        (station.inner ?? 0) === 0,
    ),
  );
}
