import type {
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { spacePort } from "./spacePort";

/**
 * Construct a minimal pure `IAutoMoviePartLeaf` furniture or equipment envelope
 * with a floor `base` port at `(0, 0, 0)` and declared contact sites.
 *
 * Used as a replaceable default when a room-kit caller omits an explicit part.
 */
export function declareFurnishingPartLeaf(input: {
  readonly width: number;
  readonly height: number;
  readonly depth: number;
  readonly material: string;
  readonly weight: IAutoMoviePartLeaf["element"]["weight"];
  readonly sites?: Readonly<Record<string, IAutoMoviePartSurface>>;
}): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width: input.width,
        height: input.height,
        depth: input.depth,
      },
      material: input.material,
      weight: input.weight,
    },
    ports: {
      base: spacePort(0, -input.height / 2, 0, "base"),
      top: spacePort(0, input.height / 2, 0, "support"),
    },
    ...(input.sites === undefined ? {} : { sites: input.sites }),
  });
}
