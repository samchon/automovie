import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { builtSpaceSubtree } from "../built-space-volume/builtSpaceSubtree";
import { requireBuiltSpace } from "../built-space-volume/requireBuiltSpace";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

export function environmentDescendantSpaces(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
): string[] {
  requireBuiltSpace(environment, spaceId);
  return [...builtSpaceSubtree(environment.spaces, spaceId)].sort(
    compareCodeUnits,
  );
}
