import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeChain } from "../../templates/mechanisms/AutoMovieArchetypeChain";

/** Add root and tip hinge ports with common directions to one link. */
export function declareChainLink(input: AutoMovieArchetypeChain.ILink): IAutoMoviePartLeaf {
  const frame = {
    type: "facing" as const,
    out: input.about,
    along: input.along,
  };
  return {
    ...input.part,
    ports: {
      ...input.part.ports,
      root: { accepts: "base", frame: { ...frame, xyz: input.root } },
      tip: { accepts: "support", frame: { ...frame, xyz: input.tip } },
    },
  };
}
