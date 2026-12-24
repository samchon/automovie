import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { sitting } from "../contact-surfaces/sitting";

/** One sleeping surface and the two outward facing seats on its long edges. */
export function declareBedSites(
  mattress: string,
  width: IAutoMovieModelDeclaration.IQuantity<"width">,
  length: IAutoMovieModelDeclaration.IQuantity<"length">,
): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<"top" | "leftSide" | "rightSide">, AutoMovieArchetypeBed.Dimension>[] {
  const half = { operator: "/", left: width, right: 2 } as const;
  return [
    {
      id: "top",
      at: { part: mattress, align: { y: "max" } },
      width,
      depth: length,
    },
    sitting({
      id: "leftSide",
      at: {
        part: mattress,
        align: { x: "max", y: "max" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
      },
      width: length,
      depth: half,
    }),
    sitting({
      id: "rightSide",
      at: {
        part: mattress,
        align: { x: "min", y: "max" },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      width: length,
      depth: half,
    }),
  ];
}
