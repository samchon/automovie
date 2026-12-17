import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { builtSpaceStatesVolume } from "../built-space-volume/builtSpaceStatesVolume";
import { builtSpaceSubtree } from "../built-space-volume/builtSpaceSubtree";
import { requireBuiltSpace } from "../built-space-volume/requireBuiltSpace";

export function environmentSpaceFidelity(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
): "exact" | "faceted" | "unstated" {
  requireBuiltSpace(environment, spaceId);
  const included: string[] = builtSpaceSubtree(environment.spaces, spaceId);
  let stated: boolean = false;
  for (const space of environment.spaces) {
    if (!included.includes(space.id) || !builtSpaceStatesVolume(space))
      continue;
    if (space.fidelity === "faceted") return "faceted";
    stated = true;
  }
  return stated ? "exact" : "unstated";
}
