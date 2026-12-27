import type { IAutoMovieGeometryError } from "@automovie/interface";

import { missGeometry } from "../geometry-result/missGeometry";

/** Tell that a source of some kind has nothing from which there is a gap. */
export function missSurface(kind: string): IAutoMovieGeometryError {
  return missGeometry(
    "mesh",
    "Nothing here is a surface, so it has no gap from anything.",
    {
      path: "$input",
      value: kind,
      expected: "One point, one triangle with an area or a ground with an area at least",
      fix: "Give the surface that is meant.",
    },
  );
}
