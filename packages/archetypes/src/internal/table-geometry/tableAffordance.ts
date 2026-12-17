import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";
import type { ITableTopFace } from "./ITableTopFace";

/** Read one contact directly on the analytic upper plane, in model metres. */
export function tableAffordance(
  table: ITableTopFace,
  id: AutoMovieArchetypeTable.Affordance,
): IAutoMovieAffordance<AutoMovieArchetypeTable.Affordance> {
  const { height, length, depth } = table;
  if (id === "top")
    return {
      id,
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(AutoMovieCoreVector3.create(0, height, 0)),
      extent: null,
      width: length,
      depth,
    };
  if (id === "stack")
    return {
      id,
      kind: "stack-top",
      frame: AutoMovieArchetypeFrame.upright(AutoMovieCoreVector3.create(0, height, 0)),
      extent: [
        AutoMovieCoreVector3.create(-length / 2, 0, -depth / 2),
        AutoMovieCoreVector3.create(length / 2, 0, -depth / 2),
        AutoMovieCoreVector3.create(length / 2, 0, depth / 2),
        AutoMovieCoreVector3.create(-length / 2, 0, depth / 2),
      ],
    };
  // The tangent is up cross outward. +X points left in the rest frame.
  const x: number = id === "left" ? 1 : id === "right" ? -1 : 0;
  const z: number = id === "front" ? 1 : id === "back" ? -1 : 0;
  return {
    id,
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create((x * length) / 2, height, (z * depth) / 2),
      AutoMovieCoreVector3.create(0, 1, 0),
      AutoMovieCoreVector3.create(z, 0, -x),
    ),
    extent: null,
    length: x === 0 ? length : depth,
  };
}
