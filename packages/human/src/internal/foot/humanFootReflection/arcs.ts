import type { IAutoMovieHumanFootReflection } from "@automovie/interface";
import { AutoMovieHumanFootGeometry } from "../../../generation/AutoMovieHumanFootGeometry";

export function arcs(
  list: IAutoMovieHumanFootReflection.ArcsList,
  sign: 1 | -1,
): IAutoMovieHumanFootReflection.ArcsResult {
  return sign === 1
    ? list.map((a: [number, number]): [number, number] => [a[0], a[1]])
    : [...list]
        .reverse()
        .map((a: [number, number]): [number, number] => [
          AutoMovieHumanFootGeometry.wrap(AutoMovieHumanFootGeometry.TWO_PI - a[1]),
          AutoMovieHumanFootGeometry.wrap(AutoMovieHumanFootGeometry.TWO_PI - a[0]),
        ]);
}
