import type { IAutoMoviePartLeaf } from "@automovie/interface";

/** Place a frame at an angle on an elliptic arc of a path. */
export function declareProjectArc(
  arc: IAutoMoviePartLeaf.IArc["arc"],
  angle: IAutoMoviePartLeaf.IArc["angle"],
): IAutoMoviePartLeaf.IArc {
  return { type: "arc", arc, angle };
}
