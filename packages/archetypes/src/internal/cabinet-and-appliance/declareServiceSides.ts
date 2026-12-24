import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeMachine.Dimension;

/**
 * The surfaces a person leans on or pushes: the cabinet's front and its `+X`
 * side, each at the middle of its face.
 */
export function declareServiceSides(): readonly IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<"front" | "side">,
  Dimension
>[] {
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  return [
    {
      id: "front",
      kind: "surface",
      at: {
        part: null,
        offset: { y: scaled(0.5, height), z: scaled(0.5, depth) },
        facing: { out: { x: 0, y: 0, z: 1 } },
      },
      width,
      depth: height,
    },
    {
      id: "side",
      kind: "surface",
      at: {
        part: null,
        offset: { x: scaled(0.5, width), y: scaled(0.5, height) },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
      },
      width: depth,
      depth: height,
    },
  ];
}
