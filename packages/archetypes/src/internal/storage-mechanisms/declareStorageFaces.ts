import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

/** The exposed side for pushing the cabinet and its upper surface. */
export function declareStorageFaces(
  width: Value,
  height: Value,
  depth: Value,
): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<"push" | "top">, AutoMovieArchetypeStorage.Dimension>[] {
  const side = { operator: "/", left: width, right: 2 } as const;
  const middle = { operator: "/", left: height, right: 2 } as const;
  return [
    {
      id: "push",
      kind: "surface",
      at: {
        part: null,
        offset: { x: side, y: middle },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      width: depth,
      depth: height,
    },
    {
      id: "top",
      kind: "surface",
      at: { part: null, offset: { y: height } },
      width,
      depth,
    },
  ];
}

type Value = IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeStorage.Dimension>;
