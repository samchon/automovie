import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";
import { AutoMovieHumanBodyAnatomy } from "../../../generation/AutoMovieHumanBodyAnatomy";

export function slider(
  params: IAutoMovieHumanParameters,
  name: "fat" | "muscularity" | "masculineFeminine",
): number {
  const measures: IAutoMovieHumanBodyMeasures =
    AutoMovieHumanBodyAnatomy.resolve(params);
  if (name === "masculineFeminine")
    return AutoMovieHumanBodyAnatomy.sexCoordinate(measures);
  if (name === "fat") return AutoMovieHumanBodyAnatomy.adiposity(measures);
  return 0;
}
