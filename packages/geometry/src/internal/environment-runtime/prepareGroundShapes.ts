import type { IAutoMovieHeightRule } from "@automovie/interface";

import type { IEnvironmentState } from "./IEnvironmentState";
import { groundShape } from "./groundShape";
import { worldDeckPatch } from "./worldDeckPatch";

/** Reuse the same parcel and bed extrema across its substrate and finish patches. */
export function prepareGroundShapes(digest: (value: unknown) => string) {
  const ranges = new Map<IAutoMovieHeightRule.IGraded, readonly [number, number]>();
  return (patch: IEnvironmentState.IPatch): ReturnType<typeof groundShape>[] => {
    const world = worldDeckPatch(patch);
    // Vertical surfaces have only their model's or passage's own solids.
    return world.layerFrame ? [] : [groundShape(world, digest, ranges)];
  };
}
