import type { IAutoMovieModelProducts, IAutoMoviePhysicalShape } from "@automovie/interface";

import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import type { IStandingBody } from "./IStandingBody";
import { environmentFrame } from "./environmentFrame";
import { standingBodies } from "./standingBodies";

/** Prepare boxes that are asked for how deep they stand in each other, however they are turned. */
export function carrierBoxes(
  extents: readonly IAutoMovieModelProducts.IExtent[],
  rails: readonly IAutoMoviePhysicalShape[],
): IStandingBody[] {
  return standingBodies(
    [...extents.map(({ min, max }) => [
      prepareSeparationCore({
        id: "",
        material: "",
        kind: "box",
        transform: environmentFrame({
          x: (min.x + max.x) / 2,
          y: (min.y + max.y) / 2,
          z: (min.z + max.z) / 2,
        }),
        halfExtents: {
          x: (max.x - min.x) / 2,
          y: (max.y - min.y) / 2,
          z: (max.z - min.z) / 2,
        },
      }),
    ]), ...rails.map((shape) => [prepareSeparationCore(shape)])],
  );
}
