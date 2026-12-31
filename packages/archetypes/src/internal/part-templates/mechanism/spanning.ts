import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";

import type { PartPoint } from "./PartPoint";

/** End centres of a strut, expressed in the member's rest frame. */
export function spanning(
  [x, y, z]: PartPoint,
  [u, v, w]: PartPoint,
): Pick<IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeStrut, string>, "type" | "from" | "to"> {
  return {
    type: "strut",
    from: { part: null, offset: { x, y, z } },
    to: { part: null, offset: { x: u, y: v, z: w } },
  };
}
